'use strict';
// The question bank: reads people's own files in many layouts, and keeps each set as a simple text file.
const fs = require('fs'), path = require('path');
const NONE = '(no answer yet)', BY_AI = '<!--ai-->';

const tidyQ = (s) => String(s || '').replace(/\s+/g, ' ').replace(/^\s*(?:q(?:uestion)?\s*\d*\s*[:.)-]|\(?\d{1,3}\s*[.):-]|[-*•▪●])\s*/i, '').replace(/\*\*|__/g, '').trim();
const tidyA = (s) => String(s || '').replace(/\r/g, '').replace(/^\s*(?:a(?:ns(?:wer)?)?\s*\d*\s*[:.)-])\s*/i, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

function parseTable(text) {
  const sep = [',', ';', '\t'].map((c) => [c, (text.split('\n').slice(0, 5).join('\n').split(c).length)]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; } else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return fromRows(rows);
}
function fromRows(rows) {
  rows = rows.map((r) => r.map((c) => String(c ?? '').trim())).filter((r) => r.some(Boolean)); if (!rows.length) return [];
  const head = rows[0].map((c) => c.toLowerCase()); let q = head.findIndex((c) => /^(questions?|q|prompt|ask)$/.test(c) || /question/.test(c)), a = head.findIndex((c) => /^(answers?|a|ans|response|reply)$/.test(c) || /answer/.test(c));
  if (q >= 0) rows = rows.slice(1);
  else { // no headings: skip a leading number column
    const numbered = rows.every((r) => /^\d*\.?$/.test(r[0] || '')); q = numbered ? 1 : 0; a = q + 1;
  }
  return rows.map((r) => ({ q: r[q], a: a >= 0 ? r[a] : '' }));
}
function parseJson(text) {
  const j = JSON.parse(text), list = Array.isArray(j) ? j : j.questions || j.cards || j.data || j.items || Object.entries(j).map(([question, answer]) => ({ question, answer }));
  return (Array.isArray(list) ? list : []).map((x) => (typeof x === 'string' ? { q: x } : { q: x.question ?? x.q ?? x.Question ?? x.prompt ?? x.front, a: x.answer ?? x.a ?? x.Answer ?? x.response ?? x.back }));
}
function parseText(text) {
  const t = text.replace(/\r/g, '').replace(/\u00a0/g, ' ');
  // "Q: ... A: ..." in any of its usual spellings
  if (/^\s*(?:\d+[.)]\s*)?(?:\*\*)?q(?:uestion)?\s*\d*\s*[:.)-]/im.test(t) && /^\s*(?:\*\*)?a(?:ns(?:wer)?)?\s*\d*\s*[:.)-]/im.test(t)) {
    return t.split(/^\s*(?:\d+[.)]\s*)?(?:\*\*)?q(?:uestion)?\s*\d*\s*[:.)-]\s*/gim).slice(1).map((b) => { const [q, ...a] = b.split(/^\s*(?:\*\*)?a(?:ns(?:wer)?)?\s*\d*\s*[:.)-]\s*/im); return { q, a: a.join('\n') }; });
  }
  const lines = t.split('\n'), isQ = (l) => /\?\s*(\*\*)?\s*$/.test(l) && l.trim().length < 300, out = [];
  if (lines.some(isQ)) {
    for (const l of lines) { if (isQ(l)) out.push({ q: l, a: '' }); else if (out.length) out[out.length - 1].a += l.replace(/^#+\s*/, '') + '\n'; }
    return out;
  }
  // A plain list of questions or topics, one on each line
  return lines.map((l) => ({ q: l.replace(/^#+\s*/, ''), a: '' })).filter((c) => { const n = c.q.trim().split(/\s+/).length; return n >= 2 && n <= 40; });
}
async function readSheet(buf) {
  const zip = await require('jszip').loadAsync(buf), un = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
  const text = async (n) => (zip.file(n) ? zip.file(n).async('string') : '');
  const shared = [...(await text('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => un([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join('')));
  const sheets = Object.keys(zip.files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort(), all = [];
  for (const s of sheets) {
    const rows = [...(await text(s)).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => { const out = []; for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const col = [...c[1]].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1, v = (c[3] || '').match(/<v>([\s\S]*?)<\/v>/)?.[1]; out[col] = /t="s"/.test(c[2]) ? shared[+v] : /t="inlineStr"/.test(c[2]) ? un(c[3] || '') : un(v || ''); } return Array.from(out, (x) => x ?? ''); });
    all.push(...fromRows(rows));
  }
  return all;
}

/** Any supported file to a clean list of { q, a }. */
async function parseFile(name, buf, readDocument) {
  const ext = path.extname(name).toLowerCase(); let list;
  if (buf.length > 30e6) throw new Error('That file is too large. The limit is 30 MB.');
  try {
    if (ext === '.xlsx') list = await readSheet(buf);
    else if (ext === '.json') list = parseJson(buf.toString('utf8').replace(/^\ufeff/, ''));
    else if (ext === '.csv' || ext === '.tsv') list = parseTable(buf.toString('utf8').replace(/^\ufeff/, ''));
    else if (['.txt', '.md', '.docx', '.pdf'].includes(ext)) list = parseText(await readDocument(name, buf));
    else throw new Error('unsupported');
  } catch (e) { throw new Error(e.message === 'unsupported' ? 'Use a PDF, Word, Excel, CSV, text or JSON file.' : `"${name}" could not be read. It may be damaged or protected.`); }
  const seen = new Set();
  return list.map((c) => ({ q: tidyQ(c.q).slice(0, 400), a: tidyA(c.a).slice(0, 4000) })).filter((c) => { const k = c.q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); if (k.length < 3 || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5000);
}

class Banks {
  constructor(builtin, mine) { this.dirs = { builtin, mine }; fs.mkdirSync(mine, { recursive: true }); }
  file(id) { const m = /^(builtin|mine)\/([^\\/]+\.md)$/.exec(id); if (!m || m[2].includes('..')) throw new Error('Unknown question set.'); return path.join(this.dirs[m[1]], m[2]); }
  mineOnly(id) { if (!id.startsWith('mine/')) throw new Error('This set came with the app, so it cannot be changed. You can switch it off.'); return this.file(id); }
  read(id) {
    return fs.readFileSync(this.file(id), 'utf8').replace(/\r/g, '').split(/^(?=Q:)/m).map((b) => b.match(/^Q:\s*(.+)\n+A:\s*([\s\S]*?)\s*$/)).filter(Boolean)
      .map((m) => { const [q, ...alts] = m[1].split('|').map((x) => x.trim()).filter(Boolean), ai = m[2].includes(BY_AI), a = m[2].replace(BY_AI, '').trim(); return { q, alts, a: a === NONE ? '' : a, ai }; });
  }
  /** Written to a side file first, so a crash or full disk cannot damage the set. */
  write(id, cards) {
    const f = this.mineOnly(id), clean = (s) => String(s).replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
    const text = `# ${path.basename(f, '.md')}\n\n` + cards.filter((c) => clean(c.q)).map((c) => `Q: ${[c.q, ...(c.alts || [])].map(clean).filter(Boolean).join(' | ')}\nA: ${(tidyA(c.a) || NONE).replace(/^(?=[QA]:)/gm, ' ')}${c.ai ? ' ' + BY_AI : ''}\n`).join('\n');
    fs.writeFileSync(f + '.new', text); fs.renameSync(f + '.new', f);
  }
  create(name) {
    const base = String(name).replace(/\.[a-z0-9]+$/i, '').replace(/[^\p{L}\p{M}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'My questions'; let n = base, i = 2;
    while (fs.existsSync(path.join(this.dirs.mine, n + '.md'))) n = `${base} ${i++}`;
    this.write(`mine/${n}.md`, []); return `mine/${n}.md`;
  }
  remove(id) { fs.rmSync(this.mineOnly(id)); }
  list(off = []) {
    const names = { 'my-answers': 'About me and my work', ai: 'Artificial intelligence', 'machine-learning': 'Machine learning', 'deep-learning': 'Deep learning', 'linear-algebra': 'Linear algebra', algorithms: 'Algorithms', 'computer-science': 'Computer science' };
    return ['mine', 'builtin'].flatMap((w) => fs.readdirSync(this.dirs[w]).filter((f) => f.endsWith('.md')).sort().map((f) => { const id = `${w}/${f}`, c = this.read(id), n = f.slice(0, -3); return { id, name: names[n] || n, mine: w === 'mine', count: c.length, missing: c.filter((x) => !x.a).length, on: !off.includes(id) }; }));
  }
}
module.exports = { Banks, parseFile, parseText, parseTable, parseJson, NONE, BY_AI };
