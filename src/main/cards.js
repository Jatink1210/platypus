'use strict';
// Instant answers: matches a spoken question to a prepared card, tolerating mishearings.
const fs = require('fs'), path = require('path');
const { soundKey, likeness } = require('../asr/text');

const DROP = new Set('a an the is are was were be been am do does did of in on to for and or that this these those it its me my mine us we i you your yours please so okay ok well now then just tell give explain define describe what whats which who can could would will shall should want know about mean meant meaning by with from at as into exactly briefly short detail first also yes yeah no right sir madam hello there have has had if any one some more say said like'.split(' '));
const SAME = { superintelligence: 'super', superai: 'super', superhai: 'super', asi: 'super', agi: 'general', weak: 'narrow', convolutional: 'cnn', convolution: 'cnn', recurrent: 'rnn', dissertation: 'thesis', project: 'thesis', platform: 'thesis', vs: 'difference', versus: 'difference', compare: 'difference', comparison: 'difference', differentiate: 'difference', distinguish: 'difference', differ: 'difference', introduction: 'introduce', intro: 'introduce', yourself: 'introduce', drawback: 'limitation', disadvantage: 'limitation', regularisation: 'regularization', normalisation: 'normalization', initialisation: 'initialization', optimiser: 'optimizer', diagonalisation: 'diagonalization', factorisation: 'factorization', tokenisation: 'tokenization', neighbor: 'neighbour', eigendecomposition: 'eigendecomposition' };
const PHRASES = [[/\bk[\s-]?n[\s-]?n\b/g, 'knn'], [/\bs[\s-]?v[\s-]?m\b/g, 'svm'], [/\bs[\s-]?v[\s-]?d\b|singular value decomposition/g, 'svd'], [/\bp[\s-]?c[\s-]?a\b|principal component analysis/g, 'pca'], [/\bc[\s-]?n[\s-]?n\b/g, 'cnn'], [/\br[\s-]?n[\s-]?n\b/g, 'rnn'], [/\bl[\s-]?l[\s-]?m(s)?\b|large language models?/g, 'llm'], [/\bn[\s-]?l[\s-]?p\b|natural language processing/g, 'nlp'],
  [/\ba\.?\s?i\.?(?![a-z])|artificial intelligence/g, 'ai'], [/\bm\.?\s?l\.?(?![a-z])|machine learning/g, 'ml'], [/deep learning/g, 'dl'], [/super[\s-]?(ai|intelligence)\b/g, 'super ai'], [/support vector machine/g, 'svm'], [/k nearest neighbou?rs?/g, 'knn'], [/back[\s-]propagation/g, 'backpropagation'], [/soft[\s-]max/g, 'softmax'], [/over[\s-]fitting/g, 'overfitting'], [/under[\s-]fitting/g, 'underfitting'], [/[ie]i?gen[\s-](values?|vectors?)/g, 'eigen$1'], [/random forests/g, 'random forest'], [/retrieval augmented generation/g, 'rag'], [/linear discriminant analysis/g, 'lda']];

const stem = (w) => (w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^siu])s$/, '$1') : w);
function words(text) {
  let t = ' ' + String(text).toLowerCase().replace(/[’']s\b/g, '').replace(/[’']/g, '') + ' ';
  for (const [re, to] of PHRASES) t = t.replace(re, to);
  return [...new Set((t.match(/[a-z0-9*+]+/g) || []).filter((w) => !DROP.has(w)).map(stem).map((w) => SAME[w] || w))];
}

// A question word alone ("where...") says nothing about the topic, so such cards need their exact wording.
const ASKING = new Set(['where', 'when', 'how', 'who', 'why', 'which', 'much', 'many', 'long', 'soon', 'come']);
const flat = (t) => ' ' + String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

class Cards {
  constructor() { this.list = []; this.df = new Map(); }
  /** Later files win ties, so personal answers beat the general ones. */
  load(dir, mine = false, off = new Set()) {
    if (!fs.existsSync(dir)) return this;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md') && !off.has(x)).sort()) {
      for (const block of fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '').split(/^(?=Q:)/m)) {
        const m = block.match(/^Q:\s*(.+)\n+A:\s*([\s\S]+?)\s*$/); if (!m) continue;
        m[2] = m[2].replace('<!--ai-->', '').trim(); if (!m[2] || m[2] === '(no answer yet)') continue;
        const asks = m[1].split('|').map((s) => s.trim()).filter(Boolean);
        const card = { q: asks[0], a: m[2].trim(), mine, keys: asks.map(words).filter((k) => k.some((w) => !ASKING.has(w))), exact: asks.filter((x) => words(x).every((w) => ASKING.has(w))).map(flat) };
        this.list.push(card);
        for (const w of new Set(card.keys.flat())) this.df.set(w, (this.df.get(w) || 0) + 1);
      }
    }
    this.vocab = [...this.df.keys()];
    return this;
  }
  weight(w) { return Math.log(1 + this.list.length / (1 + (this.df.get(w) || 0))); }
  /** Swap a misheard word for the known term it sounds like ("touring" -> "turing"). */
  repair(w) {
    if (this.df.has(w) || w.length < 5) return w;
    let best = null, k = soundKey(w);
    for (const v of this.vocab) { if (v.length < 5 || v[0] !== w[0]) continue; const s = 0.5 * likeness(w, v) + 0.5 * likeness(k, soundKey(v)); if (s >= 0.8 && (!best || s > best.s)) best = { s, v }; }
    return best ? best.v : w;
  }
  score(q, raw = '') {
    const sum = (a) => a.reduce((n, w) => n + this.weight(w), 0), total = sum(q); if (!total) return [];
    return this.list.map((card) => {
      let s = card.exact.some((x) => raw.includes(x)) ? 1 : 0;
      for (const key of card.keys) { const hit = sum(key.filter((w) => q.includes(w))); if (!hit) continue; const a = hit / total, b = hit / sum(key); s = Math.max(s, (2 * a * b) / (a + b));
        // People wrap questions in extra talk. If every key word of a card was said, that is a match too.
        if (b > 0.99 && key.length >= 2 && a >= 0.3) s = Math.max(s, 0.75 + Math.min(0.1, a / 10)); }
      return { card, s: s + (card.mine && s ? 0.01 : 0) };
    }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  }
  /** @returns {{best: object|null, score: number, near: object[]}} */
  find(text) {
    const parts = String(text || '').split(/(?<=[.?!])\s+/).slice(-4);
    // Also try the last clause alone: "leave that, what is an eigenvalue?"
    const tail = parts.at(-1)?.split(/[,:]\s+/).at(-1) || '', tries = [...parts, parts.slice(-2).join(' '), ...(/^(what|why|how|who|when|where|which|explain|define|tell)\b/i.test(tail) ? [tail] : [])];
    let best = null, score = 0; const near = new Map();
    tries.forEach((p) => {
      const q = words(p).map((w) => this.repair(w)).map((w) => SAME[w] || w); if (!q.length) return;
      for (const r of this.score(q, flat(p)).slice(0, 4)) { near.set(r.card, Math.max(near.get(r.card) || 0, r.s)); if (r.s >= score) { score = r.s; best = r.card; } }
    });
    return { best: score >= 0.74 ? best : null, score, near: [...near].filter(([, s]) => s > 0.38).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c) };
  }
}
const NUM = { one: 1, two: 2, to: 2, three: 3, four: 4, for: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
/** Matrix sizes are worked out here, because small language models get them wrong. */
function calculate(text) {
  const t = String(text).toLowerCase(); if (!/matri/.test(t) || !/multipl|product|times/.test(t)) return null;
  const n = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)', d = [...t.matchAll(new RegExp(`\\b${n}\\s*(?:by|x|\u00d7|cross)\\s*(\\d+|one|two|to|three|four|for|five|six|seven|eight|nine|ten)\\b`, 'g'))].map((m) => [m[1], m[2]].map((x) => NUM[x] || +x));
  if (d.length !== 2) return null;
  const [[a, b], [c, e]] = d;
  return b === c ? `The result is a ${a} by ${e} matrix. The inner dimensions match, since both are ${b}, and the result takes the rows of the first matrix and the columns of the second.`
    : `They cannot be multiplied in this order. The first matrix has ${b} columns but the second has ${c} rows, and those two numbers must be equal.${e === a ? ` In the reverse order it works, and gives a ${c} by ${b} matrix.` : ''}`;
}
module.exports = { Cards, words, calculate };
