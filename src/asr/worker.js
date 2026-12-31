'use strict';
// Runs in its own process so speech recognition can never freeze the interface.
const os = require('os');
const sherpa = require('sherpa-onnx-node');
const { Listener } = require('./pipeline');
const { createRecognizer, measure } = require('./engine');

let recognizer = null, quick = null, hindi = null, hindiDir = '', quickDir = '', loaded = '', listener = null, cfg = null;
const send = (m) => process.parentPort.postMessage(m);
try { os.setPriority(os.constants.priority.PRIORITY_ABOVE_NORMAL); } catch {}

async function load(c) {
  const key = c.dir + c.threads;
  if (loaded === key) return;
  recognizer = null;
  recognizer = await createRecognizer(sherpa, c);
  loaded = key;
}
/** A small, fast recogniser follows the speech live; the main one writes the final line. */
async function loadQuick(dir, c) {
  if (!dir || dir === c.dir) { quick = null; quickDir = ''; return; }
  if (quickDir !== dir) { quick = await createRecognizer(sherpa, { ...c, dir }); quickDir = dir; }
}

process.parentPort.on('message', async (e) => {
  const m = e.data;
  try {
    if (m.type === 'load') { cfg = m; await load(m); send({ type: 'reply', re: m.re, ok: true }); }
    else if (m.type === 'measure') { await load(m); send({ type: 'reply', re: m.re, ok: true, rtf: await measure(recognizer) }); }
    else if (m.type === 'start') {
      cfg = m; await load(m); await loadQuick(m.quickDir, m);
      if (m.hindiDir && hindiDir !== m.hindiDir) { hindi = await createRecognizer(sherpa, { kind: 'omni', dir: m.hindiDir, threads: m.hindiThreads }); hindiDir = m.hindiDir; }
      if (m.preload) { send({ type: 'reply', re: m.re, ok: true }); return; }
      listener = new Listener({ sherpa, recognizer, quick, hindi: m.hindiDir ? hindi : null, vadPath: m.vad, vocab: m.vocab, keepFillers: m.keepFillers, emit: send, channelOpts: { denoise: m.denoise } });
      const port = e.ports[0];
      if (port) { port.on('message', (p) => listener && listener.push(p.data.who, p.data.samples)); port.start(); }
      send({ type: 'reply', re: m.re, ok: true });
    } else if (m.type === 'vocab') listener?.setVocab(m.vocab);
    else if (m.type === 'stop') { const l = listener; listener = null; await l?.stop(); send({ type: 'reply', re: m.re, ok: true }); }
  } catch (err) { send({ type: 'reply', re: m.re, ok: false, error: String(err?.message || err) }); }
});
