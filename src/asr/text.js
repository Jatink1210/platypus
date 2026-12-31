'use strict';
// Text clean-up that runs on every recognised phrase. Pure functions, no dependencies.

// Technical words that accents and phone audio commonly turn into something else.
const TERMS = [
  [/\b(?:maj|mat|march|merch|mash|marge|mars|merg|merges)[\s-]?(?:sort|sart|sar|short|shot|sot|start)\b|\bmarch(?:ot|art|ort)\b|\bmatsar\b/gi, 'merge sort'],
  [/\b(quick|heap|bubble|insertion|selection|radix|bucket|topological)\s(?:short|shot|sot|sart)\b/gi, '$1 sort'],
  [/\bbig[\s-]?(?:o|oh)\b|\bbigo\b|\bbig (?:go|row|role)(?= (?:of n|notation|and|or)\b)|(?<=\b(?:definition|function|meaning|notation) of (?:your |the )?)big (?:go|row|role)\b/gi, 'Big O'], [/\bsmall (?:oh|go)\b|\blittle oh\b/gi, 'small o'],
  [/\b(upper|lower|tight) bond(s?)\b/gi, '$1 bound$2'], [/\ba\s?s[iy]m[pt]*totic(al)?\b|\ba symptotic\b|\basyntotic\b/gi, 'asymptotic'],
  [/\b(?:theta|teeta|tita) notation/gi, 'theta notation'], [/\bn\s?(?:q|cube|cubed)\b/gi, 'n cubed'], [/\bn square\b/gi, 'n squared'], [/\bn log ?in\b/gi, 'n log n'],
  [/\b(?:dijkstra|dextra|dykstra|dikstra)(?:'?s)?\b/gi, "Dijkstra's"], [/\b[ei]i?gen[\s-](values?|vectors?)\b/gi, 'eigen$1'], [/\bback[\s-]propagation\b/gi, 'backpropagation'],
  [/\b(over|under)[\s-]fitting\b/gi, '$1fitting'], [/\bsoft[\s-]max\b/gi, 'softmax'], [/\bgradient (?:decent|dissent)\b/gi, 'gradient descent'], [/\bnaive (?:bias|base|bays)\b/gi, 'naive Bayes'],
  [/\btouring (test|machine)\b/gi, 'Turing $1'], [/\bsuper[\s-]?a\.?i\b/gi, 'super AI'], [/\bb\.?\s?tech\b|\bb taken\b/gi, 'B.Tech'], [/\bm\.?\s?tech\b|\bm taken\b/gi, 'M.Tech'], [/\bn\.? ?p\.? (hard|complete)\b/gi, 'NP-$1'],
];
const fixTerms = (t) => TERMS.reduce((s, [re, to]) => s.replace(re, to), String(t || ''));

const FILLERS = new Set(['um', 'umm', 'uh', 'uhh', 'uhm', 'er', 'erm', 'hmm', 'mm', 'mhm', 'ah']);
const COMMON = new Set(('the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were been has had did going really very much right here where why more again still should need yes okay').split(' '));

const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'\u0900-\u097F]/g, '');

/** Remove hesitation sounds and stuttered repeats ("I I I think" -> "I think"). */
function tidy(text) {
  const out = [];
  for (const w of String(text || '').trim().split(/\s+/)) {
    if (!w) continue;
    const b = bare(w);
    if (FILLERS.has(b)) {
      // keep sentence punctuation that was attached to the filler
      if (/[.?!]$/.test(w) && out.length && !/[.?!,]$/.test(out[out.length - 1])) out[out.length - 1] += w.slice(-1);
      continue;
    }
    const prev = out.length ? bare(out[out.length - 1]) : '';
    if (b && b === prev && !['that', 'had', 'very', 'no', 'yes', 'bye'].includes(b) && !/^\d+$/.test(b)) {
      out[out.length - 1] = w;
      continue;
    }
    out.push(w);
  }
  let s = out.join(' ').replace(/\s+([,.?!])/g, '$1').replace(/^[,.\s]+/, '');
  if (s) s = s[0].toUpperCase() + s.slice(1);
  return s;
}

/** Rough sound key. Merges sounds that accents commonly swap (v/w, p/b, th/t, z/s, ph/f). */
function soundKey(s) {
  let k = s.toLowerCase().replace(/[^a-z]/g, '');
  k = k.replace(/ph/g, 'f').replace(/gh/g, 'g').replace(/ck/g, 'k').replace(/sch|sh|ch/g, 'x').replace(/th/g, 't').replace(/dh/g, 'd').replace(/bh/g, 'b')
    .replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/g(?=[eiy])/g, 'j').replace(/z/g, 's').replace(/v/g, 'w').replace(/p/g, 'b');
  const head = /^[aeiouy]/.test(k) ? 'a' : '';
  k = k.replace(/[aeiouyh]/g, '');
  return head + k.replace(/(.)\1+/g, '$1');
}

function distance(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[b.length];
}
const likeness = (a, b) => (a.length || b.length ? 1 - distance(a, b) / Math.max(a.length, b.length) : 1);

/**
 * Personal vocabulary. Lines are either a word or name to listen for ("Kubernetes")
 * or an explicit fix ("cooper netties = Kubernetes").
 */
function parseVocab(source) {
  const terms = [], fixes = [];
  for (const line of String(source || '').split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    const m = l.match(/^(.+?)\s*(?:=>|=|→)\s*(.+)$/);
    if (m) fixes.push({ re: new RegExp('(?<![A-Za-z0-9])' + m[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + '(?![A-Za-z0-9])', 'gi'), to: m[2].trim() });
    else {
      const letters = l.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (letters.length >= 4) terms.push({ text: l, letters, key: soundKey(l), words: l.split(/\s+/).length });
    }
  }
  return { terms, fixes };
}

function applyVocab(text, vocab) {
  if (!vocab || !text) return text;
  for (const f of vocab.fixes) text = text.replace(f.re, () => f.to);
  if (!vocab.terms.length) return text;
  const words = text.split(' ');
  for (let i = 0; i < words.length; i++) {
    let best = null;
    for (const t of vocab.terms) {
      for (let n = Math.max(1, t.words - 1); n <= t.words + 2 && i + n <= words.length; n++) {
        const win = words.slice(i, i + n);
        if (win.slice(0, -1).some((w) => /[.?!,;:]$/.test(w))) break;
        const joined = win.map(bare).join('').replace(/'s$/, '');
        if (joined === t.letters && win.join(' ').includes(t.text)) { best = null; n = 99; break; }
        if (n === 1 && COMMON.has(joined)) continue;
        if (n > 1 && win.every((w) => COMMON.has(bare(w)))) continue;
        const key = soundKey(joined);
        if (!key || key[0] !== t.key[0]) continue;
        const score = 0.5 * likeness(joined, t.letters) + 0.5 * likeness(key, t.key);
        if (score >= (t.letters.length < 6 ? 0.86 : 0.76) && (!best || score > best.score)) best = { score, n, t, last: win[n - 1] };
      }
    }
    if (best) {
      const tail = (best.last.match(/(?:'s)?[.?!,;:]*$/) || [''])[0];
      words.splice(i, best.n, best.t.text + tail);
      i += best.t.words - 1;
    }
  }
  return words.join(' ');
}

/** Is this phrase probably the other side leaking from the speakers into the microphone? */
function isEcho(mine, theirs) {
  const a = mine.split(/\s+/).map(bare).filter(Boolean);
  if (a.length < 3) return false;
  const b = [...new Set(theirs.split(/\s+/).map(bare).filter(Boolean))];
  // The same words heard through a room come out slightly different, so near matches count.
  const same = (w) => b.some((x) => x === w || (w.length > 3 && x.length > 3 && likeness(w, x) >= 0.6));
  return a.filter(same).length / a.length >= 0.7;
}

/** Remove the other side's words from the start of my line: "You are from Delhi? Actually no" -> "Actually no". */
function stripEcho(mine, theirs) {
  if (!theirs) return mine;
  if (isEcho(mine, theirs)) return '';
  const parts = mine.split(/(?<=[.?!])\s+/);
  while (parts.length > 1 && isEcho(parts[0], theirs)) parts.shift();
  return parts.join(' ');
}

const TAGS = /^(right|okay|ok|yeah|yes|no|really|you know|is it|isn't it|see|huh|what|sorry|pardon|can you hear me|am i audible|can you see my screen)[\s?.!,]*$/i;
const HOUSEKEEPING = /\b(un)?(mute|hide)\b|\b(turn|switch) (on|off)\b|\b(your|the) (video|camera|mic|microphone|screen|audio|voice)\b|\bhear me\b|\bsee me\b|\baudible\b|\bstay online\b|\bjoin(ed)? the (call|link|meeting)\b/i;
const ASKS = /\b(tell (me|us)|walk (me|us) through|describe|explain|talk (me|us) through|share (an example|your)|give (me|us) (an example|a)|help me understand|(want|like) to know|give me your|introduce yourself|your introduction|differentiate|define|elaborate|prove|derive|difference between|what about|how about|suppose|can you name|any idea|what's your|i'd like to (hear|know)|curious (about|how|why|what))\b/i;
const OPENERS = /^(so |and |but |okay |ok |well |now |then |great |alright |also |um |cool |thanks |right )*[, ]*(what|why|how|when|where|who|which|whose|can|could|would|will|do|does|did|are|is|was|were|have|has|had|should|shall|may)\b/i;

// Hindi question words and polite requests, in Devanagari. Speech models vary the vowel signs, so stems are kept short.
const HINDI = /(^|\s)(क्या|क्यों|क्यू|कैसे|कैसा|कैसी|कौन|कहाँ|कहां|कहा से|कब|कितन|किस|किन|बताइ|बताओ|बताए|समझाइ|समझाओ|समझाए|परिचय|इंट्रोडक्शन)/;

/** Decide whether something the other person said expects an answer. */
function isQuestion(text) {
  // "..., okay?" is a check-in, not a question
  const t = String(text || '').trim().replace(/,?\s+(right|okay|ok|yeah|you know|huh)\?$/i, '.');
  if (/[\u0900-\u097F]/.test(t)) return t.split(/\s+/).length >= 3 && HINDI.test(t) && !/(सुनाई|दिखाई|आवाज़|आवाज) .*(रही|रहा|दे)/.test(t);
  if (t.split(/\s+/).length < 3 || (HOUSEKEEPING.test(t) && t.split(/\s+/).length < 16)) return false;
  const last = t.split(/(?<=[.?!])\s+/).slice(-2).join(' ');
  const sentences = last.split(/(?<=[.?!])\s+/);
  const end = sentences[sentences.length - 1];
  if (TAGS.test(end)) return false;
  if (sentences.some((s) => s.endsWith('?') && s.split(/\s+/).length >= 4 && !TAGS.test(s))) return true;
  // Short but complete: "What is overfitting?"
  if (/^(so |and |now |okay |then )*(what|who|define|explain|why|how)\b/i.test(end) && end.split(/\s+/).length >= 3 && /^(so |and |now |okay |then )*(what(?:'s| is| are| was| do| does)|who (is|was)|define|explain|why|how) ?\S/i.test(end) && !/^what (i|we|he|she|they) /i.test(end)) return true;
  if (sentences.some((s) => ASKS.test(s))) return true;
  if (/^(so |and |okay |then )*you (are|have|were|did|do|will)\b.*(\bor\b|, (right|correct|no|isn't it)[.?]?$)/i.test(end)) return true;
  if (/\b(quick |brief |short )?introduction\b/i.test(t) && /\b(you|your)\b/i.test(t) && !/\bthank/i.test(end)) return true;
  if (/^(now |so |and |but |okay |ok )*(what|how|why|which|when|where|who) (is|are|do|does|did|would|will|can|should|shall|may|was|were|has|have|had|could|you|i|to|much|many|come|about|kind|type)\b/i.test(end) && !/^what (i|we|he|she|they) /i.test(end) && !/ (is that|is this)\.$/i.test(end) && end.split(/\s+/).length >= 4) return true;
  return OPENERS.test(end) && !/[.!]$/.test(end) && end.split(/\s+/).length >= 5;
}

module.exports = { tidy, soundKey, likeness, parseVocab, applyVocab, isEcho, stripEcho, fixTerms, isQuestion };
