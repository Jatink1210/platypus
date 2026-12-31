'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, session, desktopCapturer, globalShortcut, Tray, Menu, nativeImage, dialog, shell, clipboard, safeStorage, utilityProcess, MessageChannelMain, screen, powerSaveBlocker, powerMonitor } = require('electron');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { openStore } = require('./store'), { Models, CATALOG, recommend } = require('./models');
const { LocalBrain, CloudBrain } = require('./brain'), A = require('./assist'), F = require('./files');
const { isQuestion } = require('../asr/text'), { Cards, calculate, words } = require('./cards'), { Turn } = require('./turn');
const V = require('./services'), { Banks, parseFile } = require('./bank');

// Everything lives in one folder next to the app when possible, so it can be copied to another PC.
const HOME = process.env.UNDERTONE_HOME || (app.isPackaged ? path.dirname(process.execPath) : path.join(__dirname, '../..'));
const writable = (d) => { try { fs.mkdirSync(d, { recursive: true }); const t = path.join(d, '.w'); fs.writeFileSync(t, ''); fs.unlinkSync(t); return true; } catch { return false; } };
const DATA = writable(path.join(HOME, 'data')) ? path.join(HOME, 'data') : app.getPath('userData');
app.setPath('userData', path.join(DATA, 'browser'));
const UI = path.join(__dirname, '../ui');
if (!app.requestSingleInstanceLock()) app.quit();
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

/** A small log for finding problems. It holds errors only, never what people said. */
const LOG = path.join(DATA, 'log.txt');
function log(where, e) { try { if (fs.existsSync(LOG) && fs.statSync(LOG).size > 400000) fs.renameSync(LOG, LOG + '.old'); fs.appendFileSync(LOG, `${new Date().toISOString()} ${where}: ${String(e?.stack || e).slice(0, 900)}\n`); } catch {} if (process.env.UT_DEBUG) console.error(where, e); }
process.on('uncaughtException', (e) => log('unexpected', e));
process.on('unhandledRejection', (e) => log('unhandled', e));

const DEFAULTS = {
  theme: 'light', mode: 'general', length: 'normal', language: 'auto', autoAnswer: false, private: true, textSize: 15, opacity: 1, keepFillers: false,
  hear: '', think: '', threads: null, glass: 0.55, speech: 'en', setupDone: false, consentSeen: false, vocab: '', profile: { about: '', job: '', notes: '' }, emailStyle: '',
  buttons: [], customModes: [], webhook: '', provider: { kind: 'local', url: '', model: '' }, retainDays: 0, mic: '', micOn: true, services: {}, backupAI: true, bankOff: [],
};
let banks, cards = new Cards(), quitting = false, store, models, worker, win, overlay, capture, tray, blocker, settings, live = null, brainCache = null, replies = new Map(), replyId = 0, currentAsk = null;

const send = (ch, data) => { for (const w of [win, overlay]) if (w && !w.isDestroyed()) w.webContents.send(ch, data); };
const allModes = () => [...A.MODES, ...settings.customModes];
const modeOf = (id) => allModes().find((m) => m.id === id) || A.MODES[0];
const publicSettings = () => ({ ...settings, canHide, online: V.serviceOf(settings.provider.kind)?.name || '', cards: cards.list.length, modes: allModes() });
function save(patch) {
  settings = { ...settings, ...patch }; store.set('settings', settings);
  if ('private' in patch) applyPrivacy();
  if ('vocab' in patch) worker?.postMessage({ type: 'vocab', vocab: settings.vocab });
  if ('think' in patch || 'provider' in patch || 'backupAI' in patch) resetBrain();
  if (['think', 'provider', 'backupAI', 'hear', 'speech', 'setupDone', 'profile'].some((k) => k in patch) && !live) { clearTimeout(save.again); save.again = setTimeout(() => preload().catch(() => {}), 600); }
  send('settings', publicSettings());
}

/** Takes in data/import.json once at start: profile, special words and reference texts. */
function importProfile() {
  const f = path.join(DATA, 'import.json'); if (!fs.existsSync(f)) return;
  try {
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    const vocab = [...new Set([...settings.vocab.split('\n'), ...(d.vocab || [])].map((w) => w.trim()).filter(Boolean))].join('\n');
    settings = { ...settings, ...d.settings, profile: { ...settings.profile, ...d.profile }, vocab }; store.set('settings', settings);
    for (const doc of d.docs || []) { for (const old of store.docs().filter((x) => x.name === doc.name)) store.removeDoc(old.id); store.addDoc(doc.name, doc.text); }
    fs.rmSync(f);
  } catch (e) { console.error('import failed', e.message); }
}

/* ---------- windows ---------- */
// Windows leaves these windows out of screen shares, recordings and screenshots
// (needs Windows 10 version 2004 or newer; older versions show a black box instead).
const canHide = process.platform !== 'win32' || Number(require('os').release().split('.')[2]) >= 19041;
function applyPrivacy() {
  for (const w of [win, overlay]) if (w && !w.isDestroyed()) w.setContentProtection(settings.private);
  // A taskbar button is part of the desktop, so it would show in a full-screen share.
  if (overlay && !overlay.isDestroyed()) overlay.setSkipTaskbar(settings.private);
  if (win && !win.isDestroyed()) win.setSkipTaskbar(settings.private && !!live);
}
const prefs = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false };
function lock(w) {
  // Windows forgets the mark while a window is hidden, so set it again each time one appears.
  w.on('show', () => applyPrivacy());
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e) => e.preventDefault());
  // If a window's page crashes it is loaded again. The session itself carries on, because it lives outside the window.
  w.webContents.on('render-process-gone', (_e, d) => { if (d.reason === 'clean-exit' || quitting) return; log('window', d.reason); const now = Date.now(); w.crashes = (w.crashes || []).filter((t) => now - t < 60000).concat(now); if (w.crashes.length < 4 && !w.isDestroyed()) setTimeout(() => !w.isDestroyed() && w.reload(), 300); });
}
function openMain() {
  if (win && !win.isDestroyed()) { win.show(); win.focus(); return; }
  win = new BrowserWindow({ width: 1120, height: 760, minWidth: 760, minHeight: 520, title: 'Platypus', icon: path.join(__dirname, '../../assets/icon.png'), backgroundColor: settings.theme === 'dark' ? '#141a23' : '#edf0f5', autoHideMenuBar: true, show: false, webPreferences: prefs });
  lock(win); win.once('ready-to-show', () => win.show()); win.setContentProtection(settings.private);
  win.on('closed', () => { win = null; if (!live) app.quit(); });
  win.loadURL('app://ui/main.html');
}
function openOverlay() {
  if (overlay && !overlay.isDestroyed()) return overlay.show();
  const a = screen.getPrimaryDisplay().workArea, width = Math.min(960, Math.round(a.width * 0.66)), height = Math.min(900, Math.round(a.height * 0.84));
  // Top centre, right under the webcam, so reading an answer still looks like looking at the camera.
  let b = store.get('liveBounds', { width, height, x: a.x + Math.round((a.width - width) / 2), y: a.y + 4 });
  // Windows saved at the older, shorter size are made taller once. After that, whatever size the person chooses is kept.
  if (store.get('liveSize', 1) < 2) { b = { ...b, y: Math.min(b.y, a.y + a.height - height), height: Math.max(b.height, height) }; store.set('liveSize', 2); }
  overlay = new BrowserWindow({ ...b, minWidth: 300, minHeight: 200, frame: false, transparent: true, hasShadow: false, resizable: true, title: 'Platypus live', alwaysOnTop: true, skipTaskbar: settings.private, icon: path.join(__dirname, '../../assets/icon.png'), backgroundColor: '#00000000', webPreferences: prefs });
  lock(overlay); overlay.setAlwaysOnTop(true, 'floating'); overlay.setContentProtection(settings.private);
  overlay.on('close', () => store.set('liveBounds', overlay.getBounds())); overlay.on('closed', () => { overlay = null; if (live && !quitting) openMain(); });
  overlay.loadURL('app://ui/overlay.html');
}

/* ---------- speech ---------- */
function ensureWorker() {
  if (worker) return worker;
  worker = utilityProcess.fork(path.join(__dirname, '../asr/worker.js'), [], { serviceName: 'Platypus hearing', stdio: 'pipe' });
  worker.stderr?.on('data', (d) => process.env.UT_DEBUG && console.error(String(d)));
  worker.on('message', onSpeech);
  worker.on('exit', () => {
    worker = null; if (!quitting) log('hearing', 'process ended'); for (const r of replies.values()) r.no(new Error('Speech recognition stopped.')); replies.clear();
    if (live && !live.ending) restartHearing('Listening stopped for a moment and has been restarted.');
  });
  return worker;
}
function callWorker(msg, ports) { const re = ++replyId; ensureWorker().postMessage({ ...msg, re }, ports); return new Promise((ok, no) => replies.set(re, { ok, no })); }
const hearCfg = () => { const r = recommend({ rtf: store.get('rtf') }); const id = models.has(settings.hear) ? settings.hear : ['hear-standard', 'hear-best'].find((x) => models.has(x)); return { kind: 'parakeet', dir: models.path(id || 'hear-standard'), threads: (settings.threads || r.threads).hear }; };

function onSpeech(m) {
  if (m.type === 'reply') { const r = replies.get(m.re); replies.delete(m.re); if (r) m.ok ? r.ok(m) : r.no(new Error(m.error)); return; }
  if (!live) return;
  if (m.type === 'echo') return send('problem', 'Your speakers are being picked up by your microphone. Headphones make Platypus faster and more accurate.');
  if (settings.autoAnswer) (live.turn ??= newTurn()).hear(m);
  if (m.type === 'final') {
    live.lines.push({ who: m.who, text: m.text, at: Date.now() }); store.addLine(live.id, m.who, m.text);
    clearTimeout(live.warmTimer);
    if (usesLocal()) live.warmTimer = setTimeout(() => { if (live && !currentAsk) warmUp(); }, 150);
  }
  send('speech', m);
}
const extraEars = () => ({ quickDir: models.has('hear-standard') ? models.path('hear-standard') : '', hindiDir: settings.speech === 'hi' && models.has('hear-hindi') ? models.path('hear-hindi') : '', hindiThreads: Math.min(6, Math.max(1, Math.floor(require('os').cpus().length / 3))) });
/** Load everything when the app opens, so the first question of a call is as quick as the rest. */
async function preload() {
  if (!settings.setupDone || live) return;
  send('ready', false);
  const jobs = [];
  if (models.has('vad') && (models.has('hear-standard') || models.has('hear-best'))) jobs.push(callWorker({ type: 'start', preload: true, ...hearCfg(), ...extraEars() }));
  if (usesLocal() && models.has('runtime')) jobs.push(Promise.resolve().then(() => brain().start()).then(() => warmUp(true)));
  await Promise.allSettled(jobs); send('ready', true);
}
/** An answer starts once the other person's words form a complete question. See turn.js for pauses and follow-ons. */
const newTurn = () => new Turn({
  ask: (q, replace) => { assist({ kind: 'answer', auto: true, heardNow: q, replace }).catch(() => {}); return live?.card; },
  withdraw: (id) => { currentAsk?.abort(); send('answer', { id, state: 'withdrawn' }); },
});
/** Brings listening back after a crash, sleep or lost sound, without ending the session. */
async function restartHearing(note) {
  if (!live || live.ending || live.restarting) return;
  const s = live, now = Date.now(); s.restarts = (s.restarts || []).filter((t) => now - t < 120000).concat(now);
  if (s.restarts.length > 5) return send('problem', 'Listening keeps stopping. End this session and start a new one.');
  s.restarting = true;
  try { await startHearing(); if (note) send('problem', note); } catch (e) { log('restart', e); if (live === s) setTimeout(() => restartHearing(note), 2000); } finally { s.restarting = false; s.heardAt = Date.now(); }
}
async function startHearing() {
  const { port1, port2 } = new MessageChannelMain();
  await callWorker({ type: 'start', ...hearCfg(), ...extraEars(), vad: models.path('vad'), denoise: models.has('denoise') ? models.path('denoise') : '', vocab: settings.vocab, keepFillers: settings.keepFillers }, [port1]);
  if (capture && !capture.isDestroyed()) capture.destroy();
  capture = new BrowserWindow({ show: false, webPreferences: { ...prefs, backgroundThrottling: false } });
  await capture.loadURL('app://ui/capture.html');
  capture.webContents.on('render-process-gone', () => restartHearing('Listening stopped for a moment and has been restarted.'));
  capture.webContents.postMessage('audio-port', { mic: settings.mic, micOn: settings.micOn }, [port2]);
  if (live) live.heardAt = Date.now();
}

/* ---------- live session ---------- */
async function startSession({ title, mode }) {
  if (live) { openOverlay(); return live.id; }
  if (!models.has('vad') || !(models.has('hear-standard') || models.has('hear-best'))) throw new Error('Finish setup first: the hearing model is not downloaded yet.');
  if (mode) save({ mode });
  const id = store.startMeeting(title?.trim() || `${modeOf(settings.mode).name}, ${new Date().toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, settings.mode);
  const lite = settings.provider.kind === 'local';
  live = { id, lines: [], started: Date.now(), window: new A.Window(lite ? 7000 : 40000), system: () => A.systemPrompt({ mode: modeOf(settings.mode), profile: settings.profile, length: settings.length, language: settings.language, lite }) };
  try { await startHearing(); } catch (e) { store.removeMeeting(id); live = null; throw e; }
  blocker = powerSaveBlocker.start('prevent-app-suspension');
  live.watch = setInterval(() => { if (live && !live.ending && Date.now() - live.heardAt > 9000) { live.heardAt = Date.now(); restartHearing('The sound was lost and has been reconnected.'); } }, 3000);
  openOverlay(); if (settings.private) win?.hide(); send('live', liveState());
  warmUp();
  return id;
}
const liveState = () => (live ? { id: live.id, started: live.started, lines: live.lines.slice(-200), answers: store.recentAnswers(live.id) } : null);
async function stopSession() {
  if (!live || live.ending) return;
  live.ending = true; live.turn?.stop(); clearInterval(live.watch); const { id, lines } = live; clearTimeout(live.autoTimer); currentAsk?.abort();
  if (capture && !capture.isDestroyed()) capture.destroy();
  try { await Promise.race([callWorker({ type: 'stop' }), new Promise((r) => setTimeout(r, 15000))]); } catch {}
  clearTimeout(live.warmTimer); live = null; if (blocker != null) powerSaveBlocker.stop(blocker);
  if (!lines.length) store.removeMeeting(id); else store.updateMeeting(id, { ended: Date.now() });
  send('live', null); openMain(); applyPrivacy(); overlay?.close();
  if (lines.length) { send('open-meeting', id); makeNotes(id).catch((e) => send('problem', e.message)); }
}

/* ---------- thinking ---------- */
/** Keep the user's background already read, so personal questions start quickly. */
/** The offline AI is used directly, or kept ready in case an online service fails. */
const usesLocal = () => settings.provider.kind === 'local' || settings.backupAI;
const warmUp = (early) => { if ((live || early === true) && usesLocal() && models.has('runtime')) brain().warm(A.focused({ question: 'yourself', profile: settings.profile, length: settings.length, language: settings.language, able: able() }).system, '', 0); };
/** Is the active local model strong enough to be given the whole picture at once? */
const able = () => settings.think !== 'think-light' && (models.has('think-smart') || models.has('think-strong'));
function resetBrain() { brainCache?.stop?.(); brainCache = null; }
function localBrain() {
  const id = models.has(settings.think) ? settings.think : ['think-smart', 'think-strong', 'think-light'].find((x) => models.has(x));
  if (!id || !models.has('runtime')) throw new Error('The AI model is not downloaded yet. Open Settings to get it.');
  const r = recommend({ rtf: store.get('rtf') });
  return new LocalBrain({ exe: path.join(models.path('runtime'), 'llama-server.exe'), model: models.path(id), threads: (settings.threads || r.threads).think });
}
function brain() {
  if (brainCache) return brainCache;
  const p = settings.provider;
  if (p.kind === 'local') return (brainCache = localBrain());
  const cloud = new CloudBrain({ ...p, key: keyFor(p.kind) }); let spare = null, told = 0, fails = 0, restUntil = 0;
  const local = () => (spare ??= localBrain());
  // If the online service fails before saying anything, the offline AI answers instead.
  return (brainCache = {
    start: () => (settings.backupAI && models.has('runtime') ? local().start() : Promise.resolve()),
    warm: (...a) => { if (settings.backupAI) try { local().warm(...a); } catch {} },
    stop: () => spare?.stop(),
    async stream(req) {
      let said = false;
      // After two failures in a row the service is left alone for a minute, so a live call never waits on it again and again.
      if (settings.backupAI && Date.now() < restUntil) try { return await local().stream(req); } catch (e) { log('backup AI', e); }
      cloud.patience = live ? 3500 : 9000;
      try { const out = await cloud.stream({ ...req, onText: (t) => { said = true; req.onText?.(t); } }); fails = 0; return out; }
      catch (e) {
        if (said || req.signal?.aborted || !settings.backupAI) throw e;
        if (++fails >= 2) restUntil = Date.now() + 60000;
        log('online AI', e.message); let l; try { l = local(); } catch { throw e; }
        if (Date.now() - told > 60000) { told = Date.now(); send('problem', `${e.message} The offline AI is answering instead.`); }
        return l.stream(req);
      }
    },
  });
}
async function assist({ kind, question, custom, screen: scr, auto, heardNow, replace }) {
  if (!live) throw new Error('Start a session first.');
  currentAsk?.abort(); const ctl = (currentAsk = new AbortController()), s = live;
  const heard = s.lines.filter((l) => l.who === 'them').slice(-6).map((l) => l.text);
  // The latest real question, not a "yes" or "okay" that came after it.
  const lastThem = heardNow || [...heard].reverse().find(isQuestion) || [...heard].reverse().find((t) => t.split(' ').length > 3) || heard.at(-1) || '';
  const query = question || (kind === 'answer' ? lastThem : '');
  if (kind === 'answer' && !query) { currentAsk = null; send('answer', { id: Date.now(), label: 'Nothing heard yet', text: 'No one has spoken yet. If the call is playing, check that its sound comes out of this PC.', state: 'failed' }); return; }
  const wantsFiles = !able() || kind !== 'answer' || /\b(thesis|project|platform|dissertation|research|paper|architecture|database|model|system|result|module|evidence)\b/i.test(query) || settings.vocab.split('\n').some((w) => w.trim().length > 3 && !w.includes('=') && query.toLowerCase().includes(w.trim().toLowerCase())); // their own special words
  const passages = query && wantsFiles ? store.search(query, ['doc'], settings.provider.kind === 'local' ? 2 : 6).map((r) => r.text.slice(0, 600)) : [];
  const label = question || custom?.name || { answer: lastThem, recap: 'Recap', followup: 'Questions to ask', explain: 'Explain', todo: 'Tasks so far', screen: 'What is on screen' }[kind];
  const id = replace || Date.now(), t0 = Date.now(); let first = 0; s.card = id;
  // What they said just before, so "what went wrong there?" still makes sense.
  const found = s.lines.findLastIndex((l) => l.who === 'them' && l.text.includes(lastThem)), at = found < 0 ? s.lines.length : found;
  const before = question ? '' : s.lines.slice(Math.max(0, at - 4), at).filter((l) => l.who === 'them' && Date.now() - l.at < 30000 && l.text.split(' ').length > 4 && !isQuestion(l.text)).map((l) => l.text).join(' ');
  const local = settings.provider.kind === 'local', focus = query && ['answer', 'ask'].includes(kind) && !/\b(they|them|meeting|conversation|discuss|said|so far)\b/i.test(question || '');
  const sum = query && calculate(query), known = sum ? { best: { q: 'Calculation', a: sum }, near: [], score: 1 } : query ? lookUp(query, before) : { near: [], score: 0 };
  const prompt = (more) => A.focused({ question: query, before, passages, facts: known.score > 0.6 ? known.near.slice(0, 1).map((c) => c.a) : [], profile: settings.profile, length: settings.length, language: settings.language, more, able: !local || able() });
  if (known.best) {
    // A prepared answer appears at once, even on a very slow PC.
    const text = settings.length === 'short' ? known.best.a.split(/(?<=[.?!])\s+/)[0] : known.best.a;
    first = Date.now() - t0;
    send('answer', { id, label, text, state: 'writing', auto, first });
    // The local model adds to the prepared answer at the same time: an example, or the part of the question it did not cover.
    let more = '';
    if (settings.length !== 'short' && !sum && known.score < 0.85) {
      const show = (t) => { const n = A.newPart(text, t); if (n && !A.REFUSAL.test(n)) send('answer', { id, label, text: `${text}\n\n**AI adds:** ${n}`, state: 'writing', auto, first }); };
      try { more = await brain().stream({ ...prompt(text), max: 90, signal: ctl.signal, onText: show }); } catch { if (ctl.signal.aborted) more = ''; }
      more = A.REFUSAL.test(more) ? '' : A.newPart(text, more);
    }
    const full = more ? `${text}\n\n**AI adds:** ${more}` : text;
    send('answer', { id, label, text: full, state: 'done', auto, first }); store.addAnswer(s.id, kind, label, full);
    if (currentAsk === ctl) currentAsk = null;
    return { text: full, first, card: known.best.q };
  }
  if (!focus || A.kindOf(query) === 'me') for (const c of known.near.filter((c) => !focus || c.mine).slice(0, 2)) passages.unshift(c.a);
  send('answer', { id, label, text: '', state: 'thinking', auto });
  try {
    const max = kind === 'screen' ? 450 : A.LENGTH[settings.length][1];
    const onText = (t) => { if (A.REFUSAL.test(t)) return; first ||= Date.now() - t0; send('answer', { id, label, text: t, state: 'writing', auto, first }); };
    let text = await brain().stream({ ...(focus && prompt()), ...(!focus && { system: s.system(), prefix: s.window.render(s.lines), ask: A.askFor({ kind, custom: custom?.prompt, question, passages, screen: scr, length: settings.length, target: lastThem }) }), max, signal: ctl.signal, onText });
    if (query && A.REFUSAL.test(text)) text = await brain().stream({ system: `Answer the question correctly and directly, in words that can be read aloud. ${A.LENGTH[settings.length][0]}`, prefix: passages.length ? `HELPFUL FACTS\n${passages.join('\n')}\n\n` : '', ask: `Question: ${query}`, max, signal: ctl.signal, onText });
    send('answer', { id, label, text: text || 'No answer this time. Try again.', state: 'done', auto, first });
    if (text) store.addAnswer(s.id, kind, label, text);
    return { text, first };
  } catch (e) { send('answer', { id, label, text: ctl.signal.aborted ? '' : e.message, state: ctl.signal.aborted ? 'stopped' : 'failed', auto }); if (!ctl.signal.aborted) throw e; }
  finally { if (currentAsk === ctl) { currentAsk = null; setTimeout(() => warmUp(), 50); } }
}
/** "Why do you need that?" only makes sense with what came before it. */
function lookUp(q, before) {
  const vague = before && (/\b(that|this|it|those|these|there|same|them)\b/i.test(q) || words(q).length < 2);
  const r = cards.find(q); if (r.best || !vague) return r;
  const wide = cards.find(`${before} ${q}`); return wide.score > r.score ? wide : r;
}
async function readScreen(question) {
  const guard = !settings.private; if (guard) overlay?.setContentProtection(true);
  let file;
  try {
    const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), k = Math.min(1, 2560 / (d.size.width * d.scaleFactor));
    await new Promise((r) => setTimeout(r, 120));
    const src = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(d.size.width * d.scaleFactor * k), height: Math.round(d.size.height * d.scaleFactor * k) } });
    const shot = src.find((x) => x.display_id === String(d.id)) || src[0];
    file = path.join(DATA, `screen-${Date.now()}.png`); fs.writeFileSync(file, shot.thumbnail.toPNG());
    const text = await F.readImage(file);
    if (!text) throw new Error('No readable text was found on the screen.');
    return await assist({ kind: 'screen', question, screen: text });
  } finally { if (guard) overlay?.setContentProtection(false); if (file) fs.rmSync(file, { force: true }); }
}
const working = new Set();
async function makeNotes(id, sections) {
  if (working.has(id)) return; working.add(id);
  const step = (s) => send('notes', { id, step: s });
  try {
    const m = store.meeting(id); step('Starting');
    const notes = await A.writeNotes({ brain: brain(), meeting: m, sections: sections || modeOf(m.mode).notes, size: settings.provider.kind === 'local' ? 6500 : 60000, onStep: step });
    store.updateMeeting(id, { notes }); step(null);
    if (settings.webhook && settings.webhookAuto) await postWebhook(id);
    return notes;
  } catch (e) { step(null); throw e; } finally { working.delete(id); }
}
async function postWebhook(id) {
  const m = store.meeting(id); if (!/^https:\/\//.test(settings.webhook)) throw new Error('Add an https:// webhook address in Settings first.');
  const text = `*${m.title}*\n${m.notes}`;
  const r = await fetch(settings.webhook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(/discord/.test(settings.webhook) ? { content: text.slice(0, 1900) } : { text, title: m.title, started: new Date(m.started).toISOString(), notes: m.notes }) });
  if (!r.ok) throw new Error(`The webhook replied ${r.status}.`);
}

/* ---------- keys and question sets ---------- */
const keys = () => store.get('keys', {});
function keyFor(kind) { const enc = keys()[kind]; if (!enc) return ''; try { return safeStorage.decryptString(Buffer.from(enc, 'base64')); } catch { throw new Error('This saved key belongs to another Windows account. Add it again.'); } }
function useService(kind) {
  if (kind === 'local') return save({ provider: { kind: 'local', url: '', model: '' } });
  const s = V.serviceOf(kind), c = settings.services[kind]; if (!s || !c?.model) throw new Error('Test this service first.');
  save({ provider: { kind, url: c.url || s.url, model: c.model } });
}
function loadCards() {
  const off = (w) => new Set(settings.bankOff.filter((x) => x.startsWith(w + '/')).map((x) => x.slice(w.length + 1)));
  cards = new Cards().load(banks.dirs.builtin, false, off('builtin')).load(banks.dirs.mine, true, off('mine')); send('settings', publicSettings());
}
let filling = null;
/** Writes answers for questions that came without one. Each is saved as it is written, and marked so it can be checked. */
async function fillBank(id) {
  if (filling) throw new Error('Answers are already being written.'); if (live) throw new Error('End the session first.');
  const ctl = (filling = new AbortController()); let done = 0, failed = 0;
  try {
    const todo = banks.read(id).filter((c) => !c.a).map((c) => c.q);
    for (const q of todo) {
      if (ctl.signal.aborted) break;
      send('bank', { id, done, total: todo.length });
      try {
        const passages = A.kindOf(q) === 'me' ? store.search(q, ['doc'], 2).map((r) => r.text.slice(0, 500)) : [];
        const a = await brain().stream({ ...A.focused({ question: q, passages, profile: settings.profile, length: 'normal', language: settings.language, able: true }), max: 160, signal: ctl.signal });
        if (!a || A.REFUSAL.test(a)) { failed++; continue; }
        const now = banks.read(id), c = now.find((x) => x.q === q && !x.a); if (c) { c.a = a; c.ai = true; banks.write(id, now); done++; }
      } catch (e) { if (ctl.signal.aborted) break; if (++failed > 3 && !done) throw e; }
    }
    return { done, failed };
  } finally { filling = null; loadCards(); send('bank', { id, finished: true }); }
}

/* ---------- requests from the interface ---------- */
const api = {
  boot: () => ({ settings: publicSettings(), live: liveState(), models: models.list(), pc: { ...recommend({ rtf: store.get('rtf') }), rtf: store.get('rtf') } }),
  save: (p) => { const ok = {}; for (const k of [...Object.keys(DEFAULTS), 'webhookAuto']) if (k in p) ok[k] = p[k]; save(ok); },
  services: () => V.SERVICES.map((s) => ({ kind: s.kind, name: s.name, note: s.note, site: s.site, keyless: !!s.keyless, custom: !!s.custom, hasKey: !!keys()[s.kind], url: settings.services[s.kind]?.url || s.url, model: settings.services[s.kind]?.model || '', active: settings.provider.kind === s.kind })),
  setKey: ({ kind, key }) => {
    const s = V.serviceOf(kind), k = String(key || '').trim(); if (!s) throw new Error('Unknown service.');
    if (/\s/.test(k) || k.length > 400) throw new Error('That does not look like a key. Copy it again without spaces.');
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows cannot store keys safely on this account.');
    const all = keys(); if (k) all[kind] = safeStorage.encryptString(k).toString('base64'); else delete all[kind];
    store.set('keys', all); if (!k && settings.provider.kind === kind && !s.keyless) useService('local'); else if (settings.provider.kind === kind) resetBrain();
  },
  /** Checks the key, lists the models, and times a real answer. */
  testService: async ({ kind, url, model }) => {
    const s = V.serviceOf(kind), at = s.custom ? V.checkUrl(url || '') : s.url, key = keyFor(kind);
    if (!key && !s.keyless && !s.custom) throw new Error('Add your key first.');
    const list = await V.listModels({ kind, url: at, key }); if (!list.length && !model) throw new Error(`${s.name} has no chat models for this key.`);
    const pick = model && (list.includes(model) || !list.length) ? model : V.suggest(kind, list), t = Date.now(); let first = 0;
    await new CloudBrain({ kind, url: at, key, model: pick, patience: 20000 }).stream({ system: 'Reply in one short sentence.', prefix: '', ask: 'Say that you are ready.', max: 30, onText: () => { first ||= Date.now() - t; } });
    save({ services: { ...settings.services, [kind]: { url: s.custom ? at : '', model: pick, models: list.slice(0, 200) } } });
    if (settings.provider.kind === kind) useService(kind);
    return { models: list, model: pick, first };
  },
  setModel: ({ kind, model }) => { save({ services: { ...settings.services, [kind]: { ...settings.services[kind], model: String(model) } } }); if (settings.provider.kind === kind) useService(kind); },
  useService: (kind) => useService(kind),

  banks: () => banks.list(settings.bankOff), bank: (id) => banks.read(id),
  newBank: (name) => banks.create(name || 'My questions'),
  importBank: async ({ name, data }) => { const list = await parseFile(String(name), Buffer.from(data), F.readDocument); if (!list.length) throw new Error(`No questions were found in "${name}".`); const id = banks.create(name); banks.write(id, list); loadCards(); return { id, count: list.length, missing: list.filter((c) => !c.a).length }; },
  saveBank: ({ id, cards: list }) => { banks.write(id, list.map((c) => ({ q: String(c.q || ''), a: String(c.a || ''), alts: (c.alts || []).map(String), ai: !!c.ai }))); loadCards(); },
  toggleBank: ({ id, on }) => { save({ bankOff: on ? settings.bankOff.filter((x) => x !== id) : [...new Set([...settings.bankOff, id])] }); loadCards(); },
  removeBank: async ({ id, name }) => { const r = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Delete', 'Keep'], defaultId: 1, cancelId: 1, message: `Delete "${name}"?`, detail: 'Its questions and answers are removed from this PC. This cannot be undone.' }); if (r.response) return false; banks.remove(id); loadCards(); return true; },
  tryQuestion: (q) => { const r = cards.find(String(q)); return r.best ? { q: r.best.q, a: r.best.a } : { near: r.near.map((c) => c.q) }; },
  fillBank: (id) => fillBank(id), stopFill: () => { filling?.abort(); },
  exportBank: async ({ id, name }) => { const r = await dialog.showSaveDialog(win, { defaultPath: `${String(name).replace(/[\\/:*?"<>|]/g, '-')}.csv` }); if (r.canceled) return false; const c = (x) => `"${String(x).replace(/"/g, '""')}"`; fs.writeFileSync(r.filePath, '\ufeffQuestion,Answer\r\n' + banks.read(id).map((x) => `${c(x.q)},${c(x.a)}`).join('\r\n')); return true; },

  /** Part of the check before a call: are hearing and the AI really working right now? */
  checkHearing: async () => { const t = Date.now(); if (live) return { ms: 0 }; await callWorker({ type: 'start', preload: true, ...hearCfg(), ...extraEars() }); return { ms: Date.now() - t }; },
  checkAI: async () => { const t = Date.now(); let first = 0; await brain().stream({ system: 'Reply in one short sentence.', prefix: '', ask: 'Say that you are ready.', max: 20, onText: () => { first ||= Date.now() - t; } }); return { ms: first, where: settings.provider.kind === 'local' ? 'this PC' : V.serviceOf(settings.provider.kind).name }; },
  download: async (ids) => { for (const id of ids) if (CATALOG[id]) await models.get(id, (p) => send('download', p)); return models.list(); },
  tune: async () => { const r = await callWorker({ type: 'measure', ...hearCfg(), dir: models.path('hear-standard') }); store.set('rtf', r.rtf); return { ...recommend({ rtf: r.rtf }), rtf: r.rtf }; },
  start: startSession, stop: stopSession,
  assist, stopAnswer: () => currentAsk?.abort(), screen: ({ question } = {}) => readScreen(question),
  meetings: (q) => store.meetings(q), meeting: (id) => ({ ...store.meeting(id), working: working.has(id) }),
  updateMeeting: ({ id, ...f }) => store.updateMeeting(id, f),
  removeMeeting: async (id) => { const r = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Delete', 'Keep'], defaultId: 1, cancelId: 1, message: 'Delete this meeting?', detail: 'The transcript and notes are removed from this PC. This cannot be undone.' }); if (r.response) return false; store.removeMeeting(id); return true; },
  notes: ({ id, sections }) => makeNotes(id, sections),
  email: async (id) => { const email = await A.writeEmail({ brain: brain(), meeting: store.meeting(id), style: settings.emailStyle }); store.updateMeeting(id, { email }); return email; },
  mailto: (id) => { const m = store.meeting(id), s = m.email.match(/^Subject:\s*(.+)$/m); return shell.openExternal(`mailto:?subject=${encodeURIComponent(s ? s[1] : m.title)}&body=${encodeURIComponent(m.email.replace(/^Subject:.*\n+/m, '')).slice(0, 1800)}`); },
  webhook: postWebhook,
  export: async ({ id, type }) => {
    const m = store.meeting(id), r = await dialog.showSaveDialog(win, { defaultPath: `${m.title.replace(/[\\/:*?"<>|]/g, '-')}.${type}` });
    if (r.canceled) return false;
    if (type === 'pdf') { const b = await win.webContents.printToPDF({ pageSize: 'A4', printBackground: false }); fs.writeFileSync(r.filePath, b); }
    else fs.writeFileSync(r.filePath, type === 'json' ? JSON.stringify(m, null, 2) : type === 'txt' ? F.toText(m) : F.toMarkdown(m));
    return true;
  },
  askPast: async (q) => {
    const hits = store.search(q, ['line', 'notes', 'doc'], 14); if (!hits.length) return { text: 'Nothing in your meetings or files matches that.', from: [] };
    const from = new Map(); let size = 0;
    const lines = hits.map((h) => { const m = h.kind === 'doc' ? null : store.meeting(Number(h.ref)); if (m) from.set(m.id, m.title); return `[${m ? `${m.title}, ${new Date(m.started).toLocaleDateString()}` : 'My file'}] ${h.text.slice(0, 700)}`; }).filter((l) => (size += l.length) < (settings.provider.kind === 'local' ? 6000 : 30000));
    const text = await brain().stream({ system: 'Answer the question from the user\'s own meeting records only. If they do not contain the answer, say so. Mention which meeting it came from.', prefix: 'RECORDS\n' + lines.join('\n'), ask: `\n\nQuestion: ${q}`, max: 320, onText: (t) => send('past', t) });
    return { text, from: [...from].map(([id, title]) => ({ id, title })) };
  },
  docs: () => store.docs(), removeDoc: (id) => store.removeDoc(id),
  addDocs: async () => { const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Documents', extensions: ['pdf', 'docx', 'txt', 'md', 'csv'] }] }); for (const f of r.filePaths) { const t = await F.readDocument(f); if (t.trim()) store.addDoc(path.basename(f), t); } return store.docs(); },
  readFile: async () => { const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Documents', extensions: ['pdf', 'docx', 'txt', 'md'] }] }); return r.filePaths[0] ? F.readDocument(r.filePaths[0]) : ''; },
  coverage: () => A.coverage(settings.profile.about, settings.profile.job),
  resizeLive: ({ width, height }) => overlay?.setSize(Math.max(300, Math.round(width) || 0), Math.max(200, Math.round(height) || 0)),
  copy: (t) => clipboard.writeText(String(t)), showMain: openMain, showOverlay: () => live && openOverlay(), openData: () => shell.openPath(DATA),
};
ipcMain.handle('ut', async (e, name, arg) => {
  if (!e.senderFrame?.url.startsWith('app://ui/') || !Object.hasOwn(api, name)) return { error: 'Not allowed' };
  try { return { ok: await api[name](arg) }; } catch (err) { log(name, err); return { error: err.message || String(err) }; }
});
ipcMain.on('capture', (_e, m) => { if (process.env.UT_DEBUG) console.log('capture', m); if (live && m.who === 'them' && m.level !== undefined) live.heardAt = Date.now(); send('capture', m); });

app.on('second-instance', openMain);
app.on('before-quit', () => { quitting = true; if (live) store.updateMeeting(live.id, { ended: Date.now() }); });
app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const f = path.normalize(path.join(UI, decodeURIComponent(new URL(req.url).pathname)));
    return f.startsWith(UI + path.sep) ? net.fetch(pathToFileURL(f).href) : new Response('', { status: 404 });
  });
  const ours = (wc) => wc?.getURL().startsWith('app://ui/');
  session.defaultSession.setPermissionRequestHandler((wc, p, cb) => cb(ours(wc) && ['media', 'display-capture'].includes(p)));
  session.defaultSession.setPermissionCheckHandler((wc, p) => ours(wc) && ['media', 'display-capture'].includes(p));
  // Computer sound comes straight from Windows, so no extra audio driver and no bot in the call.
  session.defaultSession.setDisplayMediaRequestHandler(async (_r, cb) => { const [s] = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } }); cb({ video: s, audio: 'loopback' }); });
  const opened = openStore(path.join(DATA, 'undertone.db') /* original file name, kept so old meetings still open */); store = opened.store;
  if (opened.repaired) log('storage', `data file was damaged, restored from ${opened.repaired}`);
  store.closeUnfinished(); setTimeout(() => { try { store.backup(path.join(DATA, 'backups')); } catch (e) { log('backup', e); } }, 15000);
  settings = { ...DEFAULTS, ...store.get('settings', {}) };
  const built = path.join(HOME, 'App/models'); // when run from source, share the models of the built app
  models = new Models(process.env.UNDERTONE_MODELS || (!app.isPackaged && fs.existsSync(built) ? built : writable(path.join(HOME, 'models')) ? path.join(HOME, 'models') : path.join(DATA, 'models')));
  if (settings.retainDays > 0) for (const m of store.meetings()) if (m.started < Date.now() - settings.retainDays * 864e5) store.removeMeeting(m.id);
  importProfile();
  banks = new Banks(path.join(__dirname, '../knowledge'), path.join(DATA, 'knowledge')); loadCards();
  if (settings.provider.kind !== 'local' && !settings.services[settings.provider.kind]?.model) settings.provider = { kind: 'local', url: '', model: '' };
  powerMonitor.on('resume', () => restartHearing('Welcome back. Listening has been reconnected.'));
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, '../../assets/icon.png')).resize({ width: 16, height: 16 }));
  tray.setToolTip('Platypus'); tray.on('click', openMain);
  tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open Platypus', click: openMain }, { label: 'End session', click: stopSession }, { type: 'separator' }, { label: 'Quit', click: () => app.quit() }]));
  const quiet = (p) => p.catch((e) => send('problem', e.message));
  globalShortcut.register('Control+Alt+A', () => live && quiet(assist({ kind: 'answer' })));
  globalShortcut.register('Control+Alt+S', () => live && quiet(readScreen()));
  globalShortcut.register('Control+Alt+U', () => { if (!live) openMain(); else if (overlay?.isVisible()) overlay.hide(); else openOverlay(); });
  openMain(); if (opened.repaired) win.webContents.once('did-finish-load', () => setTimeout(() => send('problem', opened.repaired === 'backup' ? 'Your data file was damaged, so the latest backup was restored.' : 'Your data file was damaged and there was no backup. A copy was kept in the data folder.'), 800));
  setTimeout(() => preload().catch(() => {}), 800);
  if (!app.isPackaged && process.env.UT_SELFTEST) require(path.resolve(process.env.UT_SELFTEST))({ api, app, BrowserWindow, get: () => ({ win, overlay, capture, live, store, settings, models }), onSpeech });
});
app.on('window-all-closed', () => { if (!live) app.quit(); });
app.on('will-quit', () => { globalShortcut.unregisterAll(); resetBrain(); worker?.kill(); });
