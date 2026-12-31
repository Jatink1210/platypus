const $ = (s, r = document) => r.querySelector(s);
/** Tiny element builder. Text is always inserted as text, never as HTML. */
function h(tag, props = {}, ...kids) {
  const [t, ...cls] = tag.split('.'); const el = document.createElement(t || 'div'); if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k in el && k !== 'list') el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false)); return el;
}
function inline(s) {
  const out = []; const re = /(`[^`]+`|\*\*[^*]+\*\*)/g; let i = 0;
  for (const m of s.matchAll(re)) { out.push(s.slice(i, m.index)); out.push(m[0][0] === '`' ? h('code', {}, m[0].slice(1, -1)) : h('strong', {}, m[0].slice(2, -2))); i = m.index + m[0].length; }
  out.push(s.slice(i)); return out;
}
function md(text) {
  const box = h('div.md'); let list = null, para = [];
  const endP = () => { if (para.length) box.append(h('p', {}, inline(para.join(' ')))); para = []; };
  const lines = String(text || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; let m;
    if (/^\s*```/.test(l)) { endP(); list = null; const code = []; while (++i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i]); box.append(h('pre', {}, h('code', {}, code.join('\n')))); }
    else if ((m = l.match(/^(#{1,4})\s+(.+)/))) { endP(); list = null; box.append(h(m[1].length < 3 ? 'h3' : 'h4', {}, inline(m[2].replace(/\*\*/g, '')))); }
    else if ((m = l.match(/^\s*(?:([-*•])|\d+[.)])\s+(.+)/))) { endP(); const t = m[1] ? 'ul' : 'ol'; if (!list || list.localName !== t) box.append((list = h(t))); list.append(h('li', {}, inline(m[2]))); }
    else if (!l.trim()) { endP(); list = null; } else { list = null; para.push(l.trim()); }
  }
  endP(); return box;
}
/** Real microphones only. "Stereo Mix" and similar inputs replay the computer's own sound, not the user's voice. */
const NOT_A_MIC = /stereo mix|what u hear|wave out|loopback|cable output|virtual/i;
async function microphones() {
  const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && !['default', 'communications'].includes(d.deviceId));
  return all.filter((d) => !NOT_A_MIC.test(d.label));
}
let toastTimer;
function toast(t) { $('#toast')?.remove(); document.body.append(h('div', { id: 'toast', role: 'status' }, t)); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast')?.remove(), 5200); }
const call = async (n, a) => { try { return await ut.call(n, a); } catch (e) { toast(e.message.replace(/^Error: /, '')); throw e; } };
window.addEventListener('unhandledrejection', (e) => e.preventDefault());
ut.on('problem', toast);
