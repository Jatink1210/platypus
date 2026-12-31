const test = require('node:test'), assert = require('node:assert');
const { Turn, unfinished, join } = require('../src/main/turn');
function run(events) {
  const asked = [], gone = []; let clock = 1000, card = 0;
  const t = new Turn({ now: () => clock, wait: 40, ask: (q, replace) => { asked.push({ q, replace }); return replace || ++card; }, withdraw: (c) => gone.push(c) });
  for (const [ms, m] of events) { clock += ms; t.hear({ who: 'them', ...m }); }
  return { asked, gone, t };
}
test('an unfinished question waits for the rest', () => {
  for (const q of ['What is the necessity of', 'Can you explain the', 'So tell me', 'What is the difference between supervised and', 'How would you,']) assert.ok(unfinished(q), q);
  for (const q of ['What is overfitting', 'Why do you need that?', 'What is your name', 'How would you teach recursion']) assert.ok(!unfinished(q), q);
});
test('a pause in the middle gives one answer to the whole question', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'What is the difference between.' }], [1500, { id: 2, type: 'final', text: 'Supervised and unsupervised learning?' }]]);
  assert.equal(asked.length, 1); assert.match(asked[0].q, /difference between supervised and unsupervised learning/i);
});
test('carrying on after an answer redoes it in the same place', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'How do you make students understand?' }], [1800, { id: 2, type: 'final', text: "Let's say if you want to teach AI in the first semester itself." }]]);
  assert.equal(asked.length, 2); assert.equal(asked[1].replace, 1); assert.match(asked[1].q, /understand.*first semester/i);
});
test('small acknowledgements do not restart an answer', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'What is overfitting?' }], [900, { id: 2, type: 'final', text: 'Yeah.' }], [900, { id: 3, type: 'final', text: 'Okay.' }]]);
  assert.equal(asked.length, 1);
});
test('a new question gets its own answer', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'What is overfitting?' }], [4000, { id: 2, type: 'final', text: 'And what is your current salary?' }], [500, { id: 3, who: 'me', type: 'final', text: 'I would prefer to discuss that later sir.' }], [900, { id: 4, type: 'final', text: 'What is a covariance matrix?' }]]);
  assert.equal(asked.at(-1).q, 'What is a covariance matrix?'); assert.equal(asked.at(-1).replace, null);
});
test('pieces are joined into a sentence', () => {
  assert.equal(join(['What is the role of.', 'The kernel in a CNN?']), 'What is the role of the kernel in a CNN?');
  assert.equal(join(['What is a hash table?', 'And when would you use it?']), 'What is a hash table and when would you use it?');
});
test('questions a few seconds apart get separate answers, even when heard word by word', () => {
  const { asked } = run([[0, { id: 1, type: 'partial', text: 'What is overfitting?' }], [300, { id: 1, type: 'final', text: 'What is overfitting?' }], [3500, { id: 2, type: 'partial', text: 'Where is' }], [300, { id: 2, type: 'partial', text: 'Where is the data stored?' }], [300, { id: 2, type: 'final', text: 'Where is the data stored?' }]]);
  assert.deepEqual(asked.map((a) => [a.q, a.replace]), [['What is overfitting?', null], ['Where is the data stored?', null]]);
});
test('a long pause inside a question still gives the whole question', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'What is the difference between supervised learning.' }], [3000, { id: 2, type: 'final', text: 'And reinforcement learning?' }]]);
  assert.match(asked.at(-1).q, /supervised learning and reinforcement learning/i); assert.equal(asked.at(-1).replace, asked.length > 1 ? 1 : null);
});
test('a lead-in sentence and then a question is a new topic', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'What is overfitting?' }], [4000, { id: 2, type: 'final', text: 'See, everything can be measured on a computer.' }], [900, { id: 3, type: 'final', text: 'So why do you want students to learn mathematical notations?' }]]);
  assert.equal(asked.length, 2); assert.equal(asked[1].replace, null); assert.match(asked[1].q, /^So why do you want/);
});
test('a question cut by a short pause is still a question', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'Where shall I' }], [1300, { id: 2, type: 'final', text: 'Give it to you.' }]]);
  assert.equal(asked.at(-1)?.q, 'Where shall I give it to you.');
});
test('a new question that arrives in pieces after an old one', () => {
  const { asked } = run([[0, { id: 1, type: 'final', text: 'What is overfitting?' }], [4000, { id: 2, type: 'final', text: 'If two of our students fail your subject.' }], [1300, { id: 3, type: 'final', text: 'Again and again. What will you do?' }]]);
  assert.equal(asked.at(-1).replace, null); assert.match(asked.at(-1).q, /^If two of our students.*What will you do\?$/);
});
