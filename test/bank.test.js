const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { Banks, parseFile, parseText, parseTable, parseJson } = require('../src/main/bank'), { Cards } = require('../src/main/cards'), S = require('../src/main/services');
const doc = async (n, b) => b.toString('utf8'), f = (n, t) => parseFile(n, Buffer.from(t), doc);
test('question files in many layouts', async () => {
  assert.deepEqual(await f('a.txt', 'Q: What is a pointer?\nA: It stores an address.\n\nQ. What is C?\nAns: A language.\nIt is old.'), [{ q: 'What is a pointer?', a: 'It stores an address.' }, { q: 'What is C?', a: 'A language.\nIt is old.' }]);
  assert.deepEqual(await f('b.txt', '1. What is a stack?\nLast in, first out.\n2) What is a queue?\nFirst in, first out.\n'), [{ q: 'What is a stack?', a: 'Last in, first out.' }, { q: 'What is a queue?', a: 'First in, first out.' }]);
  assert.deepEqual(await f('c.csv', '\ufeffNo,Question,Answer\n1,"What is ""big"", really?","Large, very"\n2,Why?,\n3,Define mass,Amount of matter'), [{ q: 'What is "big", really?', a: 'Large, very' }, { q: 'Why?', a: '' }, { q: 'Define mass', a: 'Amount of matter' }]);
  assert.deepEqual(await f('d.json', '[{"question":"Who are you?","answer":"Me"},{"q":"Why?","a":"Because"}]'), [{ q: 'Who are you?', a: 'Me' }, { q: 'Why?', a: 'Because' }]);
  assert.deepEqual((await f('e.txt', 'Explain recursion\nDescribe normal forms\nExplain recursion')).map((c) => c.q), ['Explain recursion', 'Describe normal forms']);
  assert.equal((await f('hindi.txt', '1. मशीन लर्निंग क्या है?\nडेटा से सीखना।'))[0].a, 'डेटा से सीखना।');
});
test('bad files give a clear message', async () => {
  await assert.rejects(f('x.exe', 'MZ'), /Use a PDF/); await assert.rejects(f('x.json', '{broken'), /could not be read/); await assert.rejects(f('x.xlsx', 'not a zip'), /could not be read/); assert.deepEqual(await f('empty.txt', ''), []);
});
test('sets are saved, edited and used for answers', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bank-')), b = new Banks(path.join(__dirname, '../src/knowledge'), d), id = b.create('../My: set?.xlsx');
  assert.match(id, /^mine\/My set\.md$/);
  b.write(id, [{ q: 'What is the capital | of Peru?', alts: ['Peru capital'], a: 'Lima.\nQ: not a new question' }, { q: 'Unanswered one here?', a: '' }, { q: 'By AI?', a: 'Yes', ai: true }]);
  const c = b.read(id); assert.equal(c.length, 3); assert.equal(c[1].a, ''); assert.ok(c[2].ai); assert.equal(c[2].a, 'Yes');
  const cards = new Cards().load(d, true); assert.equal(cards.list.length, 2); assert.match(cards.find('Tell me, what is the capital of Peru?').best.a, /^Lima/);
  assert.equal(new Cards().load(d, true, new Set([path.basename(id)])).list.length, 0);
  assert.throws(() => b.write('builtin/ai.md', []), /came with the app/); assert.throws(() => b.read('mine/../../x.md'), /Unknown/);
  fs.rmSync(d, { recursive: true });
});
test('services: safe addresses, sensible model choice', () => {
  assert.throws(() => S.checkUrl('http://example.com/v1'), /https/); assert.equal(S.checkUrl('http://127.0.0.1:1234/v1/'), 'http://127.0.0.1:1234/v1');
  assert.equal(S.suggest('anthropic', ['big-opus-5', 'small-haiku-5']), 'small-haiku-5');
});
