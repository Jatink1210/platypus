'use strict';
// Online AI services a person can use with their own key.
const SERVICES = [
  { kind: 'groq', name: 'Groq', note: 'Very quick replies', url: 'https://api.groq.com/openai/v1', site: 'https://console.groq.com/keys', like: [/gpt-oss-120b/, /70b/, /gpt-oss/, /instant/] },
  { kind: 'gemini', name: 'Google Gemini', note: 'Good all-rounder', url: 'https://generativelanguage.googleapis.com/v1beta/openai', site: 'https://aistudio.google.com/apikey', like: [/flash-lite/, /flash/] },
  { kind: 'openai', name: 'OpenAI', note: 'GPT models', url: 'https://api.openai.com/v1', site: 'https://platform.openai.com/api-keys', like: [/mini/, /nano/] },
  { kind: 'anthropic', name: 'Anthropic', note: 'Known for careful writing', url: 'https://api.anthropic.com/v1', site: 'https://console.anthropic.com/settings/keys', like: [/haiku/, /sonnet/] },
  { kind: 'openrouter', name: 'OpenRouter', note: 'Many models with one key', url: 'https://openrouter.ai/api/v1', site: 'https://openrouter.ai/keys', like: [/gemini.*flash/, /gpt.*mini/, /haiku/] },
  { kind: 'ollama', name: 'Ollama', note: 'Models you run yourself on this PC', url: 'http://127.0.0.1:11434/v1', site: 'https://ollama.com', like: [/./], keyless: true },
  { kind: 'other', name: 'Another service', note: 'Any service that works like OpenAI', url: '', site: '', like: [/mini|flash|small|instant/], custom: true },
];
const NOT_CHAT = /embed|whisper|tts|speech|audio|image|imagen|veo|dall|moderation|guard|realtime|transcri|search|rerank|ocr|vision-preview|computer-use|robotics|aqa|sora|codex|instruct-0914|babbage|davinci/i;
const serviceOf = (kind) => SERVICES.find((s) => s.kind === kind);

function checkUrl(url) {
  let u; try { u = new URL(url); } catch { throw new Error('Enter the full address, starting with https://'); }
  const here = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(here && u.protocol === 'http:')) throw new Error('The address must start with https:// so your key stays private.');
  return url.replace(/\/+$/, '');
}

/** Turns a service's reply into something a person can act on. Never repeats the key. */
async function explain(r, name) {
  let detail = ''; try { const j = JSON.parse(await r.text()); detail = (Array.isArray(j) ? j[0] : j)?.error?.message || j.message || ''; } catch {}
  if (r.status === 401 || r.status === 403 || /api key/i.test(detail)) return `${name} did not accept this key. Check that you copied all of it.`;
  if (r.status === 429) return `${name} says you have reached your limit or run out of credit.`;
  if (r.status === 404) return `${name} does not have this model. Choose another one.`;
  if (r.status >= 500) return `${name} is having problems right now.`;
  return `${name} replied with error ${r.status}. ${String(detail).slice(0, 140)}`.trim();
}
const headers = (kind, key) => (kind === 'anthropic' ? { 'x-api-key': key, 'anthropic-version': '2023-06-01' } : key ? { authorization: `Bearer ${key}` } : {});

async function listModels({ kind, url, key }) {
  const s = serviceOf(kind); let r;
  try { r = await fetch(`${checkUrl(url || s.url)}/models${kind === 'anthropic' ? '?limit=100' : ''}`, { headers: headers(kind, key), signal: AbortSignal.timeout(12000) }); }
  catch (e) { if (/^(Enter|The address)/.test(e.message)) throw e; throw new Error(kind === 'ollama' ? 'Ollama is not running on this PC.' : `Could not reach ${s.name}. Check your internet connection.`); }
  if (!r.ok) throw new Error(await explain(r, s.name));
  const j = await r.json(), list = (j.data || j.models || []).map((m) => ({ id: String(m.id || m.name).replace(/^models\//, ''), at: Date.parse(m.created_at) || (m.created || 0) * 1000 }));
  const chat = list.filter((m) => m.id && !NOT_CHAT.test(m.id)).sort((a, b) => b.at - a.at || b.id.localeCompare(a.id, undefined, { numeric: true })).map((m) => m.id);
  return [...new Set(chat)];
}
const suggest = (kind, models) => { for (const re of serviceOf(kind).like) { const m = models.find((x) => re.test(x) && !/preview|exp|beta/.test(x)) || models.find((x) => re.test(x)); if (m) return m; } return models[0] || ''; };
module.exports = { SERVICES, serviceOf, checkUrl, explain, headers, listModels, suggest };
