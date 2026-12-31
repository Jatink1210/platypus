'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { execFile } = require('child_process');
const ASR = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/';
const HF = 'https://huggingface.co/';

// Every download is pinned to a checksum, so a corrupted or altered file is refused.
const CATALOG = {
  vad: { file: 'silero_vad.onnx', url: ASR + 'silero_vad.onnx', sha: '9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6', mb: 1, label: 'Speech detector' },
  denoise: { file: 'denoise.onnx', url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/speech-enhancement-models/gtcrn_simple.onnx', sha: 'e77603ac0c23dac3227dd2d7135b3a585cbee2679048aecfa886657d3ae1b534', mb: 1, label: 'Noise guard' },
  'hear-standard': { dir: 'hear-standard', check: 'encoder.int8.onnx', kind: 'parakeet', url: ASR + 'sherpa-onnx-nemo-parakeet_tdt_transducer_110m-en-36000-int8.tar.bz2', sha: 'f628312e9fdf8686374cb01a69425c41732529d540860311f16f37cbc32cfe9b', mb: 108, label: 'Standard hearing (English, fast on old PCs)' },
  'hear-best': { dir: 'hear-best', check: 'encoder.int8.weights', kind: 'parakeet', url: ASR + 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2', sha: '45894326b0394a80b928be7f80dad937e94275acd0ebbd8de356c95f4d539f9d', mb: 488, label: 'Best hearing (strongest on accents, 25 European languages)' },
  'hear-hindi': { dir: 'hear-hindi', check: 'model.int8.onnx', kind: 'omni', url: ASR + 'sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-v2-int8-2026-02-05.tar.bz2', sha: '951b32409aade32bd525310bb39e9666773ba3fc611a39e817f620936d76c631', mb: 280, label: 'Hindi hearing (Hindi and mixed Hindi-English)' },
  runtime: { dir: 'runtime', check: 'llama-server.exe', url: 'https://github.com/ggml-org/llama.cpp/releases/download/b13793/llama-b13793-bin-win-cpu-x64.zip', sha: 'e99a7a8c4a5e202fc4e6f50c5aee971fbec8d798e76e8627b721b955b195ed08', mb: 28, flat: true, label: 'AI runtime' },
  'think-smart': { file: 'think-smart.gguf', url: HF + 'unsloth/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-Q4_0.gguf', sha: '31d3a3c630d4e71a7416498c42660dd3805066948acaec76a47e1ffac7010132', mb: 3040, label: 'Gemma 4 E2B (recommended: quick and accurate, needs 8 GB memory or more)' },
  'think-light': { file: 'think-light.gguf', url: HF + 'unsloth/Qwen3.5-0.8B-GGUF/resolve/main/Qwen3.5-0.8B-Q4_K_M.gguf', sha: 'bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517', mb: 533, label: 'Qwen 3.5 0.8B (for very old PCs, makes more mistakes)' },
  'think-strong': { file: 'think-strong.gguf', url: HF + 'unsloth/Qwen3.5-2B-GGUF/resolve/main/Qwen3.5-2B-Q4_K_M.gguf', sha: 'aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223', mb: 1281, label: 'Qwen 3.5 2B' },
};

class Models {
  constructor(root) { this.root = root; fs.mkdirSync(root, { recursive: true }); this.active = new Map(); }
  path(id) { const m = CATALOG[id]; return path.join(this.root, m.file || m.dir); }
  has(id) { const m = CATALOG[id]; return !!m && fs.existsSync(m.file ? this.path(id) : path.join(this.path(id), m.check)); }
  list() { return Object.entries(CATALOG).map(([id, m]) => ({ id, label: m.label, mb: m.mb, ready: this.has(id), busy: this.active.has(id) })); }

  get(id, onProgress = () => {}) {
    if (this.has(id)) return Promise.resolve();
    if (!this.active.has(id)) this.active.set(id, this.fetch(id, onProgress).finally(() => this.active.delete(id)));
    return this.active.get(id);
  }
  async fetch(id, onProgress) {
    const m = CATALOG[id], part = path.join(this.root, id + '.part');
    // Resumes after a dropped connection.
    for (let attempt = 0; ; attempt++) {
      try {
        const have = fs.existsSync(part) ? fs.statSync(part).size : 0;
        const r = await fetch(m.url, { headers: have ? { range: `bytes=${have}-` } : {} });
        if (r.status !== 416) {
          if (!r.ok) throw new Error(`Download failed (${r.status})`);
          let got = r.status === 206 ? have : 0;
          const total = got + Number(r.headers.get('content-length') || 0);
          const out = fs.createWriteStream(part, { flags: r.status === 206 ? 'a' : 'w' });
          let last = 0;
          for await (const c of r.body) {
            if (!out.write(c)) await new Promise((f) => out.once('drain', f));
            got += c.length;
            if (Date.now() - last > 250) { last = Date.now(); onProgress({ id, got, total }); }
          }
          await new Promise((f, x) => out.end((e) => (e ? x(e) : f())));
        }
        break;
      } catch (e) { if (attempt >= 4) throw e; await new Promise((f) => setTimeout(f, 1500 * (attempt + 1))); }
    }
    onProgress({ id, checking: true });
    if (m.sha) {
      const h = crypto.createHash('sha256');
      for await (const c of fs.createReadStream(part)) h.update(c);
      if (h.digest('hex') !== m.sha) { fs.unlinkSync(part); throw new Error('The download was damaged. Please try again.'); }
    }
    if (m.file) fs.renameSync(part, this.path(id));
    else {
      const tmp = path.join(this.root, id + '.tmp');
      fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
      await new Promise((f, x) => execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', part, '-C', tmp], { windowsHide: true }, (e) => (e ? x(e) : f())));
      const inner = m.flat ? tmp : path.join(tmp, fs.readdirSync(tmp)[0]);
      fs.rmSync(this.path(id), { recursive: true, force: true });
      fs.renameSync(inner, this.path(id));
      fs.rmSync(tmp, { recursive: true, force: true }); fs.unlinkSync(part);
    }
    onProgress({ id, done: true });
  }
}

/** Choose models from the PC itself: memory, cores, and a real timing when one is available. */
function recommend({ rtf } = {}) {
  const gb = os.totalmem() / 2 ** 30, cores = os.cpus().length;
  const quick = rtf ? rtf < 0.05 : cores >= 12;
  return {
    hear: quick && gb >= 11 ? 'hear-best' : 'hear-standard',
    think: gb >= 7 ? 'think-smart' : 'think-light',
    threads: { hear: cores <= 2 ? 1 : 2 /* more threads do not speed up listening, but do slow the AI down */, think: cores <= 4 ? Math.max(1, cores - 1) : Math.min(6, Math.floor(cores / 2)) },
    gb: Math.round(gb), cores,
  };
}
module.exports = { Models, CATALOG, recommend };
