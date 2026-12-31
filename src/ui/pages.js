// Question bank, AI and keys, and the check before a call.
const FILES = '.pdf,.docx,.xlsx,.csv,.tsv,.txt,.md,.json';
const confirmLine = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const toggle = (on, label, fn) => h('label.switch', {}, h('input', { type: 'checkbox', checked: on, 'aria-label': label, onchange: (e) => fn(e.target.checked) }), h('i'));
const busy = async (b, text, fn) => { const was = b.textContent; b.disabled = true; b.textContent = text; try { return await fn(); } finally { if (b.isConnected) { b.disabled = false; b.textContent = was; } } };

/* ---------- question bank ---------- */
let bankOpen = null;
async function bankPage() {
  if (bankOpen) return bankSet(bankOpen);
  const sets = await call('banks'), mine = sets.filter((s) => s.mine), came = sets.filter((s) => !s.mine);
  const input = h('input', { type: 'file', multiple: true, accept: FILES, hidden: true, onchange: (e) => take(e.target.files) }), report = h('div');
  const take = async (files) => {
    report.replaceChildren(h('p.soft', {}, 'Reading your files')); const done = [];
    for (const f of files) { try { const r = await ut.call('importBank', { name: f.name, data: new Uint8Array(await f.arrayBuffer()) }); done.push(h('p', {}, h('b', {}, f.name), `: ${confirmLine(r.count, 'question', 'questions')} added${r.missing ? `, ${r.missing} without an answer` : ''}. `, h('button.link', { onclick: () => { bankOpen = r.id; go('bank'); } }, 'Open'))); } catch (e) { done.push(h('p.warn', {}, e.message)); } }
    await go('bank'); $('#report').replaceChildren(...done);
  };
  const drop = h('div.drop', { ondragover: (e) => { e.preventDefault(); drop.classList.add('over'); }, ondragleave: () => drop.classList.remove('over'), ondrop: (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files.length) take(e.dataTransfer.files); } },
    h('div', {}, h('b', {}, 'Drop a question file here'), h('p.soft', {}, 'PDF, Word, Excel, CSV, text or JSON. Questions without answers are fine: Platypus can write them for you.')), h('button.main', { onclick: () => input.click() }, 'Choose files'), input);
  report.id = 'report';
  const row = (s) => h('div.card.row', {}, toggle(s.on, `Use ${s.name}`, (on) => call('toggleBank', { id: s.id, on })), h('button.grow.open', { onclick: () => { bankOpen = s.id; go('bank'); } }, h('b', {}, s.name), h('small', {}, confirmLine(s.count, 'question', 'questions') + (s.missing ? `, ${s.missing} need an answer` : ''))));
  const q = h('input', { placeholder: 'Type a question the way someone might ask it', 'aria-label': 'Try a question' }), ans = h('div');
  const tryIt = async (e) => { e.preventDefault(); if (!q.value.trim()) return; const r = await call('tryQuestion', q.value); ans.replaceChildren(r.a ? h('div.card', {}, h('small', {}, `Saved answer for "${r.q}"`), md(r.a)) : h('p.soft', {}, `No saved answer matches, so the AI would answer this.${r.near?.length ? ` Closest: "${r.near[0]}".` : ''}`)); };
  return [head('Question bank', 'When someone asks one of these, your saved answer appears at once.', h('button', { onclick: async () => { bankOpen = await call('newBank', 'My questions'); go('bank'); } }, 'New empty set')), drop, report,
    h('form.row.try', { onsubmit: tryIt }, h('div.grow', {}, q), h('button', {}, 'Try it')), ans, h('h2', {}, 'Your sets'), ...(mine.length ? mine.map(row) : [h('p.soft', {}, 'Add a file above to start your own set.')]), h('h2', {}, 'Came with Platypus'), ...came.map(row)];
}
async function bankSet(id) {
  const info = (await call('banks')).find((s) => s.id === id); if (!info) { bankOpen = null; return bankPage(); }
  let list = await call('bank', id), find = '', shown = 40; const box = h('div'), status = h('p.soft', { id: 'fill', role: 'status' });
  const saveAll = () => call('saveBank', { id, cards: list });
  const editor = (c, isNew) => {
    const q = h('textarea', { rows: 2, value: c.q }), a = h('textarea', { rows: 6, value: c.a }), alts = h('textarea', { rows: 2, value: (c.alts || []).join('\n') });
    return h('div.card', {}, field('Question', q), field('Other ways it may be asked', alts, 'One on each line. This helps Platypus recognise it.'), field('Answer', a), h('div.row', {}, h('button.main', { onclick: async () => { if (!q.value.trim()) return toast('Write the question first.'); const old = { ...c }; Object.assign(c, { q: q.value.trim(), a: a.value.trim(), alts: alts.value.split('\n').map((x) => x.trim()).filter(Boolean), ai: false }); if (isNew) list.unshift(c); try { await saveAll(); draw(); } catch { if (isNew) list.shift(); else Object.assign(c, old); } } }, 'Save'), h('button', { onclick: draw }, 'Cancel'), !isNew && h('button.bad', { onclick: async () => { const i = list.indexOf(c); list.splice(i, 1); await saveAll(); draw(); const undo = h('button.link', { onclick: async () => { list.splice(i, 0, c); await saveAll(); draw(); } }, 'Undo'); status.replaceChildren('Question removed. ', undo); } }, 'Remove')));
  };
  const draw = () => {
    const m = list.filter((c) => !find || `${c.q} ${c.alts.join(' ')} ${c.a}`.toLowerCase().includes(find));
    box.replaceChildren(...m.slice(0, shown).map((c) => { const el = h('div.card.qa', {}, h('div.row', {}, h('b.grow', {}, c.q), c.ai && h('span.tag', {}, 'Written by AI, please check'), !c.a && h('span.tag.need1', {}, 'Needs an answer'), info.mine && h('button.plain', { onclick: () => el.replaceWith(editor(c)) }, 'Edit')), c.a ? md(c.a) : ''); return el; }), ...(m.length > shown ? [h('button', { onclick: () => { shown += 80; draw(); } }, `Show more (${m.length - shown} left)`)] : []), ...(!m.length ? [h('p.soft', {}, find ? 'Nothing matches that search.' : 'This set is empty. Add your first question.')] : []));
    const n = list.filter((c) => !c.a).length; fill.hidden = !n || !info.mine; fill.textContent = `Write ${confirmLine(n, 'missing answer', 'missing answers')} with AI`;
  };
  const stop = h('button', { hidden: true, onclick: () => call('stopFill') }, 'Stop');
  const fill = h('button', { onclick: async () => { fill.disabled = true; stop.hidden = false; status.textContent = 'Starting the AI'; try { const r = await call('fillBank', id); list = await call('bank', id); status.textContent = `${confirmLine(r.done, 'answer', 'answers')} written${r.failed ? `, ${r.failed} could not be written` : ''}. Please check them before you rely on them.`; } catch { status.textContent = ''; } fill.disabled = false; stop.hidden = true; draw(); } });
  draw();
  return [h('button.link.back', { onclick: () => { bankOpen = null; go('bank'); } }, 'Back to all sets'), head(info.name, info.mine ? null : 'This set came with Platypus. You can read it or switch it off, but not change it.', info.mine && h('button.main', { onclick: () => box.prepend(editor({ q: '', a: '', alts: [] }, true)) }, 'Add a question'), h('button', { onclick: async () => { if (await call('exportBank', { id, name: info.name })) toast('Saved'); } }, 'Export'), info.mine && h('button.bad', { onclick: async () => { if (await call('removeBank', { id, name: info.name })) { bankOpen = null; go('bank'); } } }, 'Delete set')),
    h('div.row', {}, fill, stop), status, h('input', { type: 'search', placeholder: 'Search this set', 'aria-label': 'Search this set', oninput: (e) => { find = e.target.value.trim().toLowerCase(); shown = 40; draw(); } }), box];
}
ut.on('bank', (b) => { const s = $('#fill'); if (s && b.id === bankOpen && !b.finished) s.textContent = `Writing answer ${b.done + 1} of ${b.total}`; });

/* ---------- AI and keys ---------- */
async function aiPage() {
  B = await call('boot'); const list = await call('services'), local = S.provider.kind === 'local';
  const choose = (kind) => call('useService', kind).then(() => go('ai'));
  const service = (s) => {
    const saved = S.services[s.kind] || {}, out = h('p.soft', { role: 'status' }), key = h('input', { type: 'password', autocomplete: 'off', placeholder: s.hasKey ? 'A key is saved' : 'Paste your key here', 'aria-label': `${s.name} key` });
    const url = h('input', { value: s.url, placeholder: 'https://', 'aria-label': 'Address' }), ready = !!saved.model && (s.hasKey || s.keyless || s.custom);
    const model = saved.models?.length ? h('select', { 'aria-label': 'Model', onchange: async (e) => { await call('setModel', { kind: s.kind, model: e.target.value }); test(e.target.value); } }, [...new Set([saved.model, ...saved.models])].map((m) => h('option', { value: m, selected: m === saved.model }, m))) : null;
    const test = async (m) => { if (key.value.trim()) { await call('setKey', { kind: s.kind, key: key.value }); key.value = ''; key.placeholder = 'A key is saved'; } out.className = 'soft'; out.textContent = 'Testing with a real question'; try { const r = await ut.call('testService', { kind: s.kind, url: url.value, model: m || saved.model }); await go('ai'); const d = $(`#s-${s.kind}`); d.open = true; $('[role=status]', d).className = 'good'; $('[role=status]', d).textContent = `Working. ${r.model} started answering in ${(r.first / 1000).toFixed(1)} seconds.`; } catch (e) { out.className = 'warn'; out.textContent = e.message; } };
    const go1 = h('button' + (ready ? '' : '.main'), { onclick: (e) => busy(e.target, 'Testing', () => test()) }, ready ? 'Test again' : 'Save and test');
    return h('details.card', { id: `s-${s.kind}`, open: s.active }, h('summary', {}, h('b', {}, s.name), h('small.grow', {}, ready ? saved.model : s.note), s.active ? h('span.tag.on', {}, 'In use') : ready ? h('span.tag', {}, 'Ready') : ''),
      s.custom && field('Address', url, 'For example https://my-service.com/v1'), !s.keyless && field('API key', key, 'Kept encrypted on this PC and sent only to this service.'), model && field('Model', model, 'Smaller models usually answer faster, which matters most in a live call.'), out,
      h('div.row', {}, go1, ready && !s.active && h('button.main', { onclick: () => choose(s.kind) }, 'Use this'), s.hasKey && h('button.bad', { onclick: async () => { await call('setKey', { kind: s.kind, key: '' }); toast('Key removed'); go('ai'); } }, 'Remove key'), s.site && h('a.link', { href: s.site, target: '_blank', rel: 'noreferrer' }, s.keyless ? 'Get Ollama' : 'Get a key')));
  };
  return [head('AI and keys', 'Choose who writes the answers. Your saved answers always work, with or without a key.'),
    h('div.card.pick' + (local ? '.chosen' : ''), {}, h('div.row', {}, h('div.grow', {}, h('b', {}, 'On this PC'), h('p.soft', {}, 'Free, private, and works without internet.')), local ? h('span.tag.on', {}, 'In use') : h('button', { onclick: () => choose('local') }, 'Use this')), modelList(['think-smart', 'think-light', 'think-strong'], 'think')),
    h('h2', {}, 'Use your own key'), h('p.soft', {}, 'Online AI is usually more accurate. The question, your profile and matching passages are sent to the service you choose, and it may charge you.'), ...list.map(service),
    h('div.card', {}, check('backupAI', 'Keep the offline AI ready as a backup', 'If the internet or the service fails during a call, answers continue from this PC. Uses about 3 GB of memory.')),
    h('fieldset', {}, h('legend', {}, 'How answers sound'), check('autoAnswer', 'Answer automatically', 'When the other person asks a question, suggest a reply without a click.'), field('Answer length', pick('length', [['short', 'Short'], ['normal', 'Medium'], ['long', 'Long']])), field('Answer language', pick('language', ['auto', 'English', 'Hindi', 'Spanish', 'French', 'German', 'Portuguese', 'Arabic', 'Chinese', 'Japanese'].map((x) => [x, x === 'auto' ? 'Same as the conversation' : x]))))];
}

/* ---------- check before a call ---------- */
async function peak(stream, ms) { const c = new AudioContext(), a = c.createAnalyser(), b = new Float32Array(a.fftSize); c.createMediaStreamSource(stream).connect(a); let p = 0; const end = Date.now() + ms; while (Date.now() < end) { a.getFloatTimeDomainData(b); for (const v of b) p = Math.max(p, Math.abs(v)); await new Promise((r) => setTimeout(r, 60)); } c.close(); return p; }
async function preCheck(box) {
  const row = (name) => { const s = h('span.soft', {}, 'Checking'), r = h('div.check1', {}, h('i'), h('b', {}, name), s); box.append(r); return (ok, text) => { r.classList.remove('ok', 'note', 'no'); r.classList.add(ok === true ? 'ok' : ok === null ? 'note' : 'no'); s.textContent = text; }; };
  box.replaceChildren(); const mic = row('Your microphone'), pc = row('Sound from the call'), ear = row('Speech recognition'), ai = row('AI answers'), hid = row('Hidden from screen shares'), qs = row('Question bank');
  hid(S.private && S.canHide ? true : null, !S.private ? 'Off. Turn it on in Settings if you will share your screen.' : S.canHide ? 'On' : 'This Windows version shows a black box instead.');
  qs(S.cards ? true : null, confirmLine(S.cards, 'saved answer', 'saved answers'));
  const jobs = [];
  jobs.push((async () => { if (!S.micOn) return mic(null, 'Turned off in Settings'); try { const real = await microphones(), id = real.find((d) => d.deviceId === S.mic)?.deviceId || real[0]?.deviceId; if (!id && !real.length) return mic(false, 'No microphone was found. Plug one in.'); const st = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id } } }), name = st.getAudioTracks()[0].label; mic(null, 'Say something now'); const p = await peak(st, 3500); st.getTracks().forEach((t) => t.stop()); mic(p > 0.01 ? true : null, p > 0.01 ? `Working: ${name}` : `${name} is connected but heard nothing. Speak louder, or check it is not muted.`); } catch (e) { mic(false, e.name === 'NotAllowedError' ? 'Blocked. Allow it in Windows Settings > Privacy > Microphone.' : 'Could not be opened. Another app may be using it.'); } })());
  jobs.push((async () => { let st; try { st = await navigator.mediaDevices.getDisplayMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: { width: 16, height: 16, frameRate: 1 } }); const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 520; g.gain.value = 0.04; o.connect(g).connect(c.destination); o.start(); const p = await peak(new MediaStream(st.getAudioTracks()), 1300); o.stop(); c.close(); pc(p > 0.0005, p > 0.0005 ? 'Working' : 'The test tone was not heard. Check that the PC sound is not muted.'); } catch { pc(false, 'Windows did not allow the sound to be captured. Restart Platypus and try again.'); } finally { st?.getTracks().forEach((t) => t.stop()); } })());
  jobs.push(ut.call('checkHearing').then(() => ear(true, 'Ready'), (e) => ear(false, e.message)).then(() => ut.call('checkAI')).then((r) => ai(r.ms < 3500 ? true : null, `Ready on ${r.where}. Starts in ${(r.ms / 1000).toFixed(1)} seconds.`), (e) => ai(false, e.message)));
  await Promise.all(jobs);
}
