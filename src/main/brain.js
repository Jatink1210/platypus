'use strict';
// Talks to a language model: the built-in local one, or a service the user has a key for.
const { spawn } = require('child_process');
const path = require('path'), os = require('os'), net = require('net'), crypto = require('crypto');

const { serviceOf, checkUrl, explain, headers } = require('./services');

const freePort = () => new Promise((f) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => f(port)); }); });
async function* sse(body) {
  const dec = new TextDecoder(); let buf = '';
  for await (const c of body) {
    buf += dec.decode(c, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l.startsWith('data:') && l !== 'data: [DONE]') { try { yield JSON.parse(l.slice(5)); } catch {} } }
  }
}
const safe = (s) => String(s).replace(/<\|/g, '< |');

class LocalBrain {
  constructor({ exe, model, threads, ctx = 8192 }) { Object.assign(this, { exe, model, threads, ctx }); this.queue = Promise.resolve(); }
  start() { return (this.ready ??= this.launch().catch((e) => { this.ready = null; throw e; })); }
  async launch() {
    this.port = await freePort(); this.key = crypto.randomBytes(16).toString('hex');
    const p = (this.proc = spawn(this.exe, ['-m', this.model, '--host', '127.0.0.1', '--port', String(this.port), '-c', String(this.ctx), '-t', String(this.threads), '-np', '2', '--no-webui', '--jinja', '--reasoning-budget', '0'], { windowsHide: true, stdio: 'ignore', cwd: path.dirname(this.exe), env: { ...process.env, LLAMA_API_KEY: this.key } }));
    let dead = false;
    p.on('error', () => { dead = true; });
    p.on('exit', () => { dead = true; if (this.proc === p) { this.ready = null; this.proc = null; } });
    // Listening always wins over thinking when the processor is busy.
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
    for (let i = 0; i < 400 && !dead; i++) {
      try { if ((await fetch(`http://127.0.0.1:${this.port}/health`)).ok) return; } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error('The local AI could not start.');
  }
  stop() { const p = this.proc; this.proc = null; this.ready = null; p?.kill(); }
  post(body, signal) {
    return fetch(`http://127.0.0.1:${this.port}/v1/chat/completions`, { method: 'POST', signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${this.key}` }, body: JSON.stringify({ cache_prompt: true, chat_template_kwargs: { enable_thinking: false }, ...body }) });
  }
  /** Read the conversation so far while people are still talking, so the answer can start at once. */
  warm(system, prefix, slot = 0) {
    if (this.busy || this.warming) return;
    this.warming = new AbortController();
    this.start().then(() => this.post({ messages: [{ role: 'system', content: safe(system) }, { role: 'user', content: safe(prefix) || 'Question:' }], max_tokens: 1, id_slot: slot }, this.warming?.signal)).then((r) => r.text()).catch(() => {}).finally(() => { this.warming = null; });
  }
  stream(req) { const run = this.queue.then(() => this.run(req)); this.queue = run.catch(() => {}); return run; }
  /** If the local AI stops unexpectedly before it has said anything, it is restarted once and asked again. */
  async run(req) {
    let said = false;
    try { return await this.once({ ...req, onText: (t) => { said = true; req.onText?.(t); } }); }
    catch (e) { if (said || req.signal?.aborted) throw e; this.stop(); return this.once(req); }
  }
  async once({ system, prefix, ask, max, signal, onText, slot = 0 }) {
    signal?.throwIfAborted();
    this.busy = true; this.warming?.abort();
    try {
      await this.start();
      const r = await this.post({ messages: [{ role: 'system', content: safe(system) }, { role: 'user', content: safe(prefix) + safe(ask) }], max_tokens: max, stream: true, temperature: 0.2, top_p: 0.9, id_slot: slot }, signal);
      if (!r.ok) throw new Error(`Local AI error ${r.status}`);
      let out = '';
      for await (const j of sse(r.body)) { const t = j.choices?.[0]?.delta?.content; if (t) { out += t; const clean = out.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trimStart(); if (clean) onText?.(clean); } }
      return out.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();
    } finally { this.busy = false; }
  }
}

class CloudBrain {
  constructor({ kind, url, key, model, patience = 6000 }) { const s = serviceOf(kind); Object.assign(this, { kind, name: s.name, url: checkUrl(url || s.url), key, model, patience }); if (!model) throw new Error(`Choose a model for ${s.name} first.`); }
  async stream({ system, prefix, ask, max, signal, onText }) {
    const anthropic = this.kind === 'anthropic', stop = new AbortController(); let late = false, timer;
    // A service that goes quiet is given up on, so the offline AI can take over in time.
    const wait = (ms) => { clearTimeout(timer); timer = setTimeout(() => { late = true; stop.abort(); }, ms); };
    const off = () => stop.abort(); signal?.addEventListener('abort', off); if (signal?.aborted) stop.abort();
    wait(this.patience);
    try {
      const r = await fetch(`${this.url}${anthropic ? '/messages' : '/chat/completions'}`, {
        method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json', ...headers(this.kind, this.key) },
        body: JSON.stringify(anthropic ? { model: this.model, max_tokens: Math.max(max, 1024), stream: true, system, messages: [{ role: 'user', content: prefix + ask }] }
          : { model: this.model, stream: true, messages: [{ role: 'system', content: system }, { role: 'user', content: prefix + ask }] }),
      });
      if (!r.ok) throw new Error(await explain(r, this.name));
      let out = '';
      for await (const j of sse(r.body)) {
        if (j.error) throw new Error(`${this.name}: ${String(j.error.message || 'something went wrong').slice(0, 140)}`);
        const t = anthropic ? j.delta?.text : j.choices?.[0]?.delta?.content;
        if (t) { wait(12000); out += t; const clean = out.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trimStart(); if (clean) onText?.(clean); }
      }
      out = out.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();
      if (!out) throw new Error(`${this.name} sent an empty answer.`);
      return out;
    } catch (e) {
      if (late) throw new Error(`${this.name} took too long to answer.`);
      if (signal?.aborted) throw e;
      throw e instanceof TypeError ? new Error(`Could not reach ${this.name}. Check your internet connection.`) : e;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', off); }
  }
}
module.exports = { LocalBrain, CloudBrain };
