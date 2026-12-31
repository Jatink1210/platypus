'use strict';
// Follows one speaker's whole turn. People pause in the middle of a question, so a pause alone does not end it:
// an unfinished question waits, and if they carry on after an answer has appeared, it is redone for the full question.
const { isQuestion, likeness } = require('../asr/text');

const HANGING = new Set('a an the of to in on at for from with by about into between and or but so if when while because that which who whom whose what how why where is are was were be been do does did can could would will should shall may might have has had your my our their his her its this these those than as like using such very more most some any let lets say suppose explain describe define tell me us you i we they'.split(' '));
const CARRIES_ON = /^(of|in|on|at|for|from|with|by|about|into|between|and|or|if|while|because|that|which|using|like|such|than|as|to|let'?s say|for example|especially|particularly|means?|i mean)\b/i;
const SETS_UP = /^(so |and |now |okay |well |see )*(if|suppose|imagine|assume|let'?s say|consider|given|say)\b/i;
const ACK = /^(yeah|yes|yep|okay|ok|right|hmm|hm|mm|sure|great|good|alright|all right|fine|no|thank you|thanks|haan|achha|theek hai)[\s.,!?]*$/i;

const bare = (t) => t.toLowerCase().replace(/[^a-z0-9\u0900-\u097F' ]/g, ' ').replace(/\s+/g, ' ').trim();
const LIGHT = new Set([...HANGING, ...'yeah yes okay ok right hmm um uh well now then just also please actually basically know see mean thing things there here it not no sir madam'.split(' ')]);
const content = (t) => bare(t).split(' ').filter((w) => w.length > 1 && !LIGHT.has(w));

/** "What is the role of" has more to come. "What is overfitting" does not. */
function unfinished(q) {
  const t = q.trim();
  if (/\?$/.test(t)) return false;
  if (/[,\-–…]$/.test(t)) return true;
  const w = bare(t).split(' ');
  // "What are you?" and "How do you do" are complete, but "tell me", "what is the" and "the use of" are not.
  return HANGING.has(w[w.length - 1]) && !(w.length > 3 && /^(you|me|us|it|this|that|they|we|i)$/.test(w[w.length - 1]) && !/^(tell|let|what if)/.test(w.slice(-2).join(' ')));
}

/** Speech recognition ends every piece with a full stop. Remove it where the sentence plainly carries on. */
function join(parts) {
  return parts.filter(Boolean).reduce((all, p) => {
    if (!all) return p;
    const on = CARRIES_ON.test(p) || unfinished(all.replace(/\.$/, ''));
    return on ? `${all.replace(/[.,?]$/, '')} ${p[0].toLowerCase() === p[0] || /^(I|I'm|AI|[A-Z]{2,})\b/.test(p) ? p : p[0].toLowerCase() + p.slice(1)}` : `${all} ${p}`;
  }, '');
}

/** From the last question they asked to the end of what they have said. */
function questionIn(text) {
  if (!isQuestion(text)) {
    // The last sentence may only add detail: "How do you teach AI? Say, in the first semester."
    const s = text.split(/(?<=[.?!])\s+/); if (s.length < 2 || !s.some(isQuestion)) return '';
  }
  const parts = text.split(/(?<=[.?!])\s+/);
  for (let i = parts.length - 1; i >= 0; i--) if (isQuestion(parts[i])) {
    // "If two students fail. What will you do?" needs its first half.
    while (i > 0 && (SETS_UP.test(parts[i - 1]) || (i > 1 && SETS_UP.test(parts[i - 2])))) i--;
    return parts.slice(i).filter((p) => !ACK.test(p)).join(' ');
  }
  return text;
}

class Turn {
  /** @param ask (question, cardToReplace) => cardId   @param withdraw (cardId) => void */
  constructor({ ask, withdraw, now = Date.now, wait = 1300, gap = 6000 }) {
    Object.assign(this, { ask, withdraw, now, wait, gap });
    this.reset();
  }
  reset() { clearTimeout(this.timer); this.mark = null; this.parts = []; this.phrase = 0; this.seen = ''; this.q = ''; this.card = null; this.asks = 0; this.fromPhrase = 0; }
  stop() { clearTimeout(this.timer); }

  hear(m) {
    const t = this.now();
    if (m.who === 'me') { if (m.type === 'final' && m.text.split(' ').length > 3) this.reset(); return; }
    if (m.type !== 'partial' && m.type !== 'final') return;
    const quiet = t - (this.last || 0);
    if (quiet > this.gap) this.reset();
    // After a clear break, remember where the new talk starts. It becomes a new question if it can stand on its own,
    // even when it arrives in pieces. If it cannot, it is the rest of the last question.
    else if (m.id !== this.phrase && quiet > 1900 && this.q && !unfinished(this.q)) this.mark = this.parts.length;
    let aside = false;
    if (this.mark != null) {
      const since = this.parts.slice(this.mark), tail = join([...since, m.text]);
      const rest = CARRIES_ON.test(tail) && !SETS_UP.test(tail); // "in the first semester", "and why"
      if (!rest) {
        if (questionIn(tail)) { this.reset(); this.parts = since; } else aside = true; // a lead-in: wait for its question
      }
    }
    this.last = t;

    const same = m.id === this.phrase && bare(this.seen) === bare(m.text), ends = /\?$/.test(m.text.trim());
    this.asks = ends ? (m.id === this.phrase ? this.asks + 1 : 1) : 0;
    this.phrase = m.id; this.seen = m.text;
    if (!same || m.type === 'final') clearTimeout(this.timer);
    const full = join([...this.parts, m.text]);
    if (m.type === 'final') this.parts.push(m.text);
    if (!aside) this.judge(full, m.type === 'final' || same || m.pause || this.asks >= 2, m);
  }

  judge(full, settled, m) {
    const q = questionIn(full).split(' ').slice(-70).join(' ');
    if (!q) {
      if (m.type === 'final' && this.card && this.fromPhrase === m.id) { this.withdraw(this.card); this.q = ''; this.card = null; }
      return;
    }
    if (!settled || !this.adds(q)) return;
    if (unfinished(q)) { clearTimeout(this.timer); this.timer = setTimeout(() => this.go(q, m.id), this.wait); return; }
    this.go(q, m.id);
  }

  /** Is there anything here that the current answer has not already taken into account? */
  adds(q) {
    if (!this.q) return true;
    const had = content(this.q); if (!content(q).length) return bare(q) !== bare(this.q);
    return content(q).some((w) => !had.some((x) => x === w || (w.length > 3 && x.length > 3 && likeness(x, w) > 0.7)));
  }

  go(q, phrase) { this.q = q; this.fromPhrase = phrase; this.card = this.ask(q, this.card); }
}
module.exports = { Turn, unfinished, join, questionIn };
