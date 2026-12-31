// Plays recordings through the real live pipeline in real time and reports accuracy and delay.
// usage: node test/live-bench.js <clipsDir> <modelDir> [threads] [snrDb] [maxClips]
const fs = require('fs'), path = require('path'), sherpa = require('sherpa-onnx-node');
const { Listener } = require('../src/asr/pipeline'), { createRecognizer } = require('../src/asr/engine');
const [, , clips, dir, threads = '2', snr = '', max = '30'] = process.argv;
const norm = (s) => s.toLowerCase().replace(/[’`]/g, "'").replace(/-/g, ' ').replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter((w) => w && !['um', 'uh', 'mm', 'hmm', 'er', 'erm', 'ah', 'mhm'].includes(w));
const ed = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
(async () => {
  const all = JSON.parse(fs.readFileSync(path.join(clips, 'manifest.json')));
  const step = Math.max(1, Math.floor(all.length / +max)), man = all.filter((_, i) => i % step === 0).slice(0, +max);
  const rec = await createRecognizer(sherpa, { kind: 'parakeet', dir, threads: +threads });
  let words = [], lags = [], first = [], startAt = 0, waiting = false, drops = 0;
  const l = new Listener({ sherpa, recognizer: rec, vadPath: path.join(__dirname, '../models/silero_vad.onnx'), channelOpts: { denoise: path.join(__dirname, '../models/denoise.onnx'), ...JSON.parse(process.env.OPTS || '{}') }, emit: (e) => {
    if (e.type === 'partial' || e.type === 'final') { if (waiting) { first.push(Date.now() - startAt); waiting = false; } }
    if (e.type === 'final') { words.push(e.text); lags.push(e.lag); }
    if (e.type === 'drop') drops++;
  } });
  let errs = 0, tot = 0, sil = 0, usedGuard = false;
  const feed = async (a) => { for (let i = 0; i < a.length; i += 1600) { const t = Date.now(); l.push('them', a.slice(i, i + 1600)); if (!process.env.FAST) await new Promise((r) => setTimeout(r, Math.max(0, 100 - (Date.now() - t)))); } };
  for (const c of man) {
    let a = Float32Array.from(sherpa.readWave(path.join(clips, c.file), false).samples);
    const pad = new Float32Array(a.length + 16000 * 1.4); pad.set(a, 3200); a = pad;
    if (snr) { let e = 0; for (const v of a) e += v * v; const g = Math.sqrt(e / a.length) / Math.pow(10, +snr / 20); let lp = 0; for (let i = 0; i < a.length; i++) { lp = 0.95 * lp + 0.05 * (rnd() * 2 - 1); a[i] += g * (lp * 5 + (rnd() - 0.5)); } }
    words = []; startAt = Date.now() + 200; waiting = true;
    await feed(a);
    if (process.env.FAST) { await l.stop(); usedGuard ||= !!l.channels.them.cleaner; l.channels = {}; }
    while (l.busy || l.finals.length) await new Promise((r) => setTimeout(r, 20));
    const A = norm(c.text), B = norm(words.join(' ')), e = ed(A, B); errs += e; tot += A.length; if (!B.length) sil++;
  }
  const med = (x) => x.sort((p, q) => p - q)[x.length >> 1];
  console.log(process.env.OPTS || '', { usedGuard, clips: man.length, snr: snr || 'clean', errorPct: +(100 * errs / tot).toFixed(1), nothingHeard: sil, drops, firstWordsMs: med(first), finalAfterPhraseMs: med(lags), worstFinalMs: Math.max(...lags), loadFactor: +l.rtf.toFixed(3) });
})();
