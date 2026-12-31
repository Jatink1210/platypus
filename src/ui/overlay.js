let S, started = Date.now();
const talk = $('#talk'), answers = $('#answers'), lines = new Map(), cards = new Map();
const near = (el) => el.scrollHeight - el.scrollTop - el.clientHeight < 60;
function line(id, who, text, live) {
  const stick = near(talk); let el = lines.get(id);
  if (!el) { el = h(`div.say${who === 'me' ? '.me' : ''}`, {}, h('small', {}, who === 'me' ? 'You' : 'Them'), h('span')); lines.set(id, el); talk.append(el); if (talk.children.length > 250) talk.firstChild.remove(); }
  el.lastChild.textContent = text; el.classList.toggle('live', !!live); if (stick) talk.scrollTop = talk.scrollHeight;
}
ut.on('speech', (m) => {
  if (m.type === 'partial' || m.type === 'final') { line(m.id, m.who, m.text, m.type === 'partial'); if (m.type === 'final') lines.delete(m.id); }
  else if (m.type === 'drop') { lines.get(m.id)?.remove(); lines.delete(m.id); }
});
ut.on('capture', (m) => { const e = $('#e-' + m.who); if (m.level !== undefined) { e.classList.add('on'); e.style.setProperty('--l', Math.min(1, m.level * 5).toFixed(2)); } else { e.classList.toggle('on', m.on); if (m.error) toast(m.error); } });
ut.on('answer', (a) => showAnswer(a));
function showAnswer(a) {
  let c = cards.get(a.id);
  if (a.state === 'withdrawn') { c?.remove(); cards.delete(a.id); return; }
  if (!c) { c = h('div.ans', {}, h('div.q', {}, h('span', {}, (a.auto ? 'Auto: ' : '') + (a.label || 'Answer')), h('button.plain', { onclick: () => { ut.call('copy', c.text); toast('Copied'); } }, 'Copy')), h('div.md')); cards.set(a.id, c); $('.empty', answers)?.remove(); answers.prepend(c); answers.scrollTop = 0; }
  if (a.state === 'stopped' && !c.text) { c.remove(); return; }
  if (a.label) $('.q span', c).textContent = (a.auto ? 'Auto: ' : '') + a.label;
  const stick = answers.scrollTop < 40; c.text = a.text || c.text; c.classList.toggle('failed', a.state === 'failed');
  c.lastChild.replaceWith(a.state === 'thinking' ? h('div.md.soft', {}, 'Thinking') : md(c.text)); if (stick) answers.scrollTop = 0;
}
// No hover tips or native dropdowns here: Windows draws those as separate windows, which a screen share could show.
const act = (label, a, cls = '') => h('button' + cls, { onclick: () => call('assist', a) }, label);
function draw(s) {
  S = s; document.documentElement.dataset.theme = 'dark'; document.documentElement.style.setProperty('--glass', s.glass); $('#see').value = Math.round(s.glass * 100); document.body.style.setProperty('--size', s.textSize + 'px');
  $('#modes').replaceChildren(...s.modes.map((m) => h('button' + (m.id === s.mode ? '.main' : ''), { role: 'menuitem', onclick: () => { menu(false); call('save', { mode: m.id }); } }, m.name)));
  $('#shield').textContent = !s.private ? 'Visible' : s.canHide ? 'Hidden' : 'Black box';
  $('#acts').replaceChildren(act('What to say', { kind: 'answer' }, '.main'), act('Recap', { kind: 'recap' }), act('Ask them', { kind: 'followup' }), act('Explain', { kind: 'explain' }), act('Tasks', { kind: 'todo' }),
    h('button', { onclick: () => { call('screen', { question: $('#q').value }); $('#q').value = ''; } }, 'Read screen'), ...s.buttons.filter((b) => b.name && b.prompt).map((b) => act(b.name, { kind: 'custom', custom: b })),
    h('button', { 'aria-pressed': s.autoAnswer, onclick: () => call('save', { autoAnswer: !S.autoAnswer }) }, s.autoAnswer ? 'Auto answer: on' : 'Auto answer: off'));
}
ut.on('settings', draw);
const menu = (on) => { $('#modes').hidden = !on; $('#mode').setAttribute('aria-expanded', on); };
$('#mode').onclick = () => menu($('#modes').hidden);
addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });
$('#grip').onpointerdown = (e) => {
  const g = e.target, x = e.screenX - innerWidth, y = e.screenY - innerHeight; g.setPointerCapture(e.pointerId);
  g.onpointermove = (v) => ut.call('resizeLive', { width: v.screenX - x, height: v.screenY - y });
  g.onpointerup = () => { g.onpointermove = null; };
};
$('#see').oninput = (e) => document.documentElement.style.setProperty('--glass', e.target.value / 100);
$('#see').onchange = (e) => call('save', { glass: e.target.value / 100 });
$('#main').onclick = () => call('showMain');
$('#end').onclick = (e) => { e.target.disabled = true; e.target.textContent = 'Saving'; call('stop'); };
$('.ask').onsubmit = (e) => { e.preventDefault(); const q = $('#q').value.trim(); if (q) call('assist', { kind: 'ask', question: q }); $('#q').value = ''; };
setInterval(() => { const s = Math.floor((Date.now() - started) / 1000); $('#clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 1000);
call('boot').then((b) => { draw(b.settings); if (b.live) { started = b.live.started; b.live.lines.forEach((l, i) => { line('old' + i, l.who, l.text); }); (b.live.answers || []).forEach((a, i) => showAnswer({ id: 'old' + i, label: a.q, text: a.a, state: 'done' })); } if (!answers.children.length) answers.append(h('p.empty.soft', {}, 'Listening. Press "What to say" when you want help, or type a question below.')); });
