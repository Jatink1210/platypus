'use strict';
// Turns raw 16 kHz audio into live and final phrases.
// One recogniser is shared by both channels (me / them). When the PC falls behind,
// live previews are dropped first so finished phrases are never lost.
const { tidy, parseVocab, applyVocab, stripEcho, fixTerms } = require('./text');

const RATE = 16000;
const HISTORY = RATE * 40;

/** Removes fan, desk and traffic rumble below the voice range without smearing speech. */
function highPass(hz) {
  if (!hz) return (x) => x;
  const w = 2 * Math.PI * hz / RATE, al = Math.sin(w) / Math.SQRT2, c = Math.cos(w), a0 = 1 + al;
  const b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

class Channel {
  constructor(id, sherpa, vadPath, opts = {}) {
    this.id = id;
    this.vad = new sherpa.Vad({
      sileroVad: { model: vadPath, threshold: opts.threshold ?? 0.35, minSilenceDuration: opts.silence ?? 0.45, minSpeechDuration: 0.2, maxSpeechDuration: opts.longest ?? 14, windowSize: 512 },
      sampleRate: RATE, numThreads: 1, provider: 'cpu', debug: 0,
    }, 40);
    this.ring = new Float32Array(HISTORY);
    this.total = 0;
    this.pend = new Float32Array(0);
    this.speechStart = -1;
    this.lastPartialAt = 0;
    this.peak = 0;
    this.gain = 1;
    this.level = 0;
    this.hp = highPass(opts.cut ?? 100);
    this.floor = 0.001;
    this.voice = 0;
    this.guard = opts.guard ?? 'auto'; // auto | on | off
    this.denoisePath = opts.denoise;
    this.sherpa = sherpa;
    this.vadPend = new Float32Array(0);
    this.vadSkew = 0;
  }

  /**
   * The recogniser always gets the untouched recording: noise removal smears consonants and
   * measurably adds errors. The cleaned copy is only used to tell when someone is speaking.
   */
  feedVad(win) {
    if (this.guard === 'auto' && !this.cleaner && this.denoisePath && this.total > RATE * 2 && this.floor > 0.0015 && this.voice / this.floor < 12) this.useCleaner();
    if (this.guard === 'on' && !this.cleaner) this.useCleaner();
    if (!this.cleaner) return this.vad.acceptWaveform(win);
    const out = this.cleaner.run({ samples: win, sampleRate: RATE, enableExternalBuffer: false }).samples;
    const buf = new Float32Array(this.vadPend.length + out.length);
    buf.set(this.vadPend); buf.set(out, this.vadPend.length);
    let i = 0;
    for (; i + 512 <= buf.length; i += 512) this.vad.acceptWaveform(buf.slice(i, i + 512));
    this.vadPend = buf.slice(i);
  }

  useCleaner() {
    this.cleaner = new this.sherpa.OnlineSpeechDenoiser({ model: { gtcrn: { model: this.denoisePath }, numThreads: 1, provider: 'cpu', debug: 0 } });
  }

  slice(from, to) {
    from = Math.max(from, this.total - HISTORY, 0);
    to = Math.min(to, this.total);
    const out = new Float32Array(Math.max(0, to - from));
    for (let i = 0; i < out.length; i++) out[i] = this.ring[(from + i) % HISTORY];
    return out;
  }

  /** Quiet or far-away speakers are lifted slowly; loud ones are left alone. */
  autoGain(win) {
    let e = 0;
    for (let i = 0; i < win.length; i++) { win[i] = this.hp(win[i]); e += win[i] * win[i]; }
    const rms = Math.sqrt(e / win.length);
    this.level = rms;
    // Track the quietest recent level (room noise) and the usual speaking level.
    // How long they have been quiet, so a pause is noticed at once instead of at the next regular look.
    this.quiet = rms < Math.max(this.floor * 2.2, this.voice * 0.18) ? (this.quiet || 0) + win.length / 16 : 0;
    if (!this.quiet) this.looked = false;
    this.floor = rms < this.floor ? this.floor * 0.9 + rms * 0.1 : this.floor * 1.002;
    if (this.speechStart >= 0) this.voice = this.voice ? this.voice * 0.98 + rms * 0.02 : rms;
    if (this.speechStart >= 0 && rms > 0.002) {
      this.peak = this.peak ? this.peak * 0.97 + rms * 0.03 : rms;
      const want = Math.min(8, Math.max(1, 0.06 / this.peak));
      this.gain += (want - this.gain) * 0.05;
    }
    if (this.gain > 1.05) for (let i = 0; i < win.length; i++) win[i] = Math.max(-1, Math.min(1, win[i] * this.gain));
    return win;
  }

  /** @returns {Array<{start:number,end:number}>} finished phrases, in absolute samples */
  push(samples) {
    const buf = new Float32Array(this.pend.length + samples.length);
    buf.set(this.pend);
    buf.set(samples, this.pend.length);
    const done = [];
    let i = 0;
    for (; i + 512 <= buf.length; i += 512) {
      const win = this.autoGain(buf.slice(i, i + 512));
      for (let k = 0; k < 512; k++) this.ring[(this.total + k) % HISTORY] = win[k];
      this.total += 512;
      this.feedVad(win);
      const talking = this.vad.isDetected();
      if (talking && this.speechStart < 0) this.speechStart = this.total - RATE * 0.5;
      done.push(...this.drain());
      if (!talking) this.speechStart = -1;
    }
    this.pend = buf.slice(i);
    return done;
  }

  drain() {
    const done = [];
    while (!this.vad.isEmpty()) {
      const s = this.vad.front(false);
      this.vad.pop();
      done.push({ start: s.start, end: s.start + s.samples.length });
      this.speechStart = this.vad.isDetected() ? s.start + s.samples.length : -1;
    }
    return done;
  }

  flush() {
    this.vad.flush();
    const d = this.drain();
    this.speechStart = -1;
    return d;
  }
}

class Listener {
  /** @param emit (event) => void; events: partial, final, stats, level */
  constructor({ sherpa, recognizer, quick, hindi, vadPath, emit, vocab = '', keepFillers = false, channelOpts = {} }) {
    Object.assign(this, { sherpa, recognizer, quick: quick || recognizer, hindi, vadPath, emit, keepFillers, channelOpts });
    // The Hindi model is heavier, so long sentences are taken in shorter pieces to keep up.
    if (hindi) this.channelOpts = { longest: 6, silence: 0.35, ...channelOpts };
    this.setVocab(vocab);
    this.channels = {};
    this.finals = [];
    this.busy = false;
    this.rtf = 0;
    this.lag = 0;
    this.recentThem = [];
    this.themLive = '';
    this.echoes = 0;
    this.nextId = 1;
    this.liveIds = {};
    this.idleWaiters = [];
  }

  setVocab(v) { this.vocab = parseVocab(v); }

  channel(id) {
    return (this.channels[id] ??= new Channel(id, this.sherpa, this.vadPath, this.channelOpts));
  }

  push(id, samples) {
    const ch = this.channel(id);
    for (const seg of ch.push(samples)) this.finish(ch, seg);
    this.pump();
  }

  finish(ch, seg) {
    const pad = RATE * 0.12;
    this.finals.push({ ch, audio: ch.slice(seg.start - pad, seg.end + pad), id: this.liveId(ch.id), at: Date.now(), t: (seg.start / RATE) });
    delete this.liveIds[ch.id];
  }

  liveId(chId) { return (this.liveIds[chId] ??= this.nextId++); }

  async pump() {
    if (this.busy) return;
    this.busy = true;
    try {
      for (;;) {
        // The other person comes first: their question matters more than a tidy record of my own words.
        const urgent = this.finals.findIndex((f) => f.ch.id === 'them');
        const live = this.nextPartial(urgent >= 0 ? 'none' : this.finals.length ? 'them' : 'all');
        if (!live && this.finals.length) { await this.decodeFinal(this.finals.splice(Math.max(0, urgent), 1)[0]); continue; }
        if (!live) break;
        await this.decodePartial(live);
      }
    } finally {
      this.busy = false;
      if (!this.finals.length) this.idleWaiters.splice(0).forEach((f) => f());
    }
  }

  /** Preview cadence adapts: never more than about a third of the time is spent on previews. */
  nextPartial(who) {
    if (who === 'none') return null;
    const now = Date.now();
    let pick = null;
    for (const ch of Object.values(this.channels)) {
      if (ch.speechStart < 0 || (who === 'them' && ch.id !== 'them')) continue;
      if (ch.id === 'me' && this.channels.them?.speechStart >= 0) continue; // probably their voice from my speakers
      const len = (ch.total - ch.speechStart) / RATE;
      if (len < 0.6) continue;
      const wait = Math.max(ch.id === 'them' ? 260 : 500, (this.lastPartialMs || 0) * (ch.id === 'them' ? 1.6 : 3));
      const paused = ch.id === 'them' && ch.quiet >= 190 && !ch.looked;
      if (now - ch.lastPartialAt < wait && !paused) continue;
      if (paused) { ch.looked = true; ch.pausing = true; pick = ch; break; }
      if (!pick || ch.lastPartialAt < pick.lastPartialAt) pick = ch;
    }
    return pick;
  }

  async decode(audio, engine = this.recognizer) {
    const t = process.hrtime.bigint();
    const s = engine.createStream();
    s.acceptWaveform({ samples: audio, sampleRate: RATE });
    const r = await engine.decodeAsync(s);
    const ms = Number(process.hrtime.bigint() - t) / 1e6;
    const rtf = ms / 1000 / Math.max(0.5, audio.length / RATE);
    this.rtf = this.rtf ? this.rtf * 0.8 + rtf * 0.2 : rtf;
    return { text: this.polish(r.text), ms };
  }

  polish(text) {
    const t = this.keepFillers ? String(text).trim() : tidy(text);
    return applyVocab(fixTerms(t), this.vocab);
  }

  /** Hindi and English are told apart by the script the Hindi model writes, checked once early in each phrase. */
  async speaksHindi(ch, id, audio) {
    if (!this.hindi) return false;
    ch.lang ??= {};
    if (ch.lang.id === id) return ch.lang.hindi;
    if (audio.length < RATE * 1.1) return ch.lang.hindi || false; // assume the last language until there is enough to judge
    const { text } = await this.decode(audio.slice(-RATE * 3), this.hindi);
    const deva = (text.match(/[\u0900-\u097F]/g) || []).length, latin = (text.match(/[a-z]/gi) || []).length;
    ch.lang = { id, hindi: deva > latin };
    return ch.lang.hindi;
  }

  async decodePartial(ch) {
    const id = this.liveId(ch.id);
    ch.lastPartialAt = Date.now();
    const pause = ch.pausing; ch.pausing = false;
    const audio = ch.slice(ch.speechStart, ch.total), hindi = await this.speaksHindi(ch, id, audio);
    const { text, ms } = await this.decode(audio, hindi ? this.hindi : this.quick);
    this.lastPartialMs = ms;
    if (ch.id === 'them' && text) this.themLive = text;
    if (text && this.liveIds[ch.id] === id) this.emit({ type: 'partial', id, who: ch.id, text, pause });
  }

  async decodeFinal(job) {
    const hindi = await this.speaksHindi(job.ch, job.id, job.audio);
    let { text, ms } = await this.decode(job.audio, hindi ? this.hindi : this.recognizer);
    const seconds = job.audio.length / RATE;
    this.lag = Date.now() - job.at;
    const who = job.ch.id;
    const empty = !/[a-z0-9\u0900-\u097F]/i.test(text);
    // A sub-second blip that decodes to one word is nearly always a click, cough or door.
    const blip = seconds < 0.55 && text.split(' ').length < 2 && !/^(yes|no|yeah|okay|sure|hi|hello|thanks|right)\b/i.test(text);
    let echo = false;
    const now = Date.now();
    this.recentThem = this.recentThem.filter((x) => now - x.at < 9000);
    if (who === 'them') { this.recentThem.push({ at: now, text }); this.themLive = ''; }
    else {
      // Speakers feed the other voice back into the microphone, often before their own line is finished.
      const rest = stripEcho(text, [...this.recentThem.map((x) => x.text), this.themLive].join(' '));
      echo = !rest; if (rest !== text) this.echoes++;
      if (rest) text = rest;
      if (this.echoes === 4) this.emit({ type: 'echo' });
    }
    if (empty || blip || echo) this.emit({ type: 'drop', id: job.id, who, reason: empty ? 'noise' : blip ? 'blip' : 'echo' });
    else this.emit({ type: 'final', id: job.id, who, text, t: job.t, seconds, ms: Math.round(ms), lag: this.lag });
    this.emit({ type: 'stats', rtf: this.rtf, lag: this.lag, queue: this.finals.length });
  }

  async stop() {
    for (const ch of Object.values(this.channels)) for (const seg of ch.flush()) this.finish(ch, seg);
    if (!this.busy && !this.finals.length) return;
    const wait = new Promise((r) => this.idleWaiters.push(r));
    this.pump();
    await wait;
  }
}

module.exports = { Listener, RATE };
