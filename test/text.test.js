const test = require('node:test'), assert = require('node:assert');
const { tidy, parseVocab, applyVocab, isEcho, isQuestion } = require('../src/asr/text');
test('tidy drops fillers and stutters', () => {
  assert.equal(tidy('um I I think, uh, we we should go'), 'I think, we should go');
  assert.equal(tidy('uh.'), '');
  assert.equal(tidy('I know that that works'), 'I know that that works');
});
test('vocabulary repairs accented hearings', () => {
  const v = parseVocab('Kubernetes\nPostgres\nViburnum\ngit hub = GitHub\nVaishnavi');
  assert.equal(applyVocab('we run cooper netties in prod.', v), 'we run Kubernetes in prod.');
  assert.equal(applyVocab('store it in post gress, please', v), 'store it in Postgres, please');
  assert.equal(applyVocab('push to git hub now', v), 'push to GitHub now');
  assert.equal(applyVocab('ask Waishnawi about it', v), 'ask Vaishnavi about it');
});
test('vocabulary leaves ordinary speech alone', () => {
  const v = parseVocab('Kubernetes\nPostgres\nAcme Robotics\nJira\nRedis\nReact');
  for (const s of ['I would like to talk about the progress we made', 'the post was great and people reacted well', 'she is ready to read this', 'we compared several robots and customers'])
    assert.equal(applyVocab(s, v), s);
});
test('echo detection', () => {
  assert.ok(isEcho('tell me about your last project', 'Can you tell me about your last project please?'));
  assert.ok(!isEcho('my last role was at a bank', 'Can you tell me about your last project please?'));
});
test('question detection', () => {
  for (const s of ['Can you walk me through a project you are proud of?', 'So tell me about yourself.', 'Okay great. What is the difference between a mutex and a semaphore?', 'how would you scale this to a million users'])
    assert.ok(isQuestion(s), s);
  for (const s of ['Right?', 'We shipped it last week.', 'That makes sense, okay?', 'Can you hear me?', 'What I did was move the date.'])
    assert.ok(!isQuestion(s), s);
});
const { cleanNotes, coverage } = require('../src/main/assist');
test('notes are tidied', () => {
  assert.equal(cleanNotes('# Notes\n## Tasks\n*   "- You: Send it."\n*   "- None mentioned"\n## Risks\nNone mentioned'), '## Tasks\n- You: Send it.\n\n## Risks\n- None mentioned');
});
test('role comparison finds evidence and gaps', () => {
  const r = coverage('Built payment services in Go.\nMentored junior engineers.', '- Experience building services in Go\n- Strong knowledge of Kubernetes');
  assert.deepEqual(r.items.map((i) => i.level), ['shown', 'missing']);
});
const { calculate } = require('../src/main/cards');
test('matrix sizes are calculated', () => {
  assert.match(calculate('If I multiply a three by two matrix with a two by four matrix, what is the size?'), /3 by 4/);
  assert.match(calculate('product of a 2x3 matrix and a 2x3 matrix'), /cannot/);
  assert.equal(calculate('what is a matrix'), null);
});
const { newPart } = require('../src/main/assist');
test('additions that repeat or stop halfway are dropped', () => {
  const a = 'We compare the study size, method and date, then show both with their sources.';
  assert.equal(newPart(a, a), '');
  assert.equal(newPart(a, 'For example, a larger trial from last year deserves more weight. After that we would'), 'For example, a larger trial from last year deserves more weight.');
});
const T = require('../src/asr/text');
test('misheard technical terms are repaired', () => {
  assert.equal(T.fixTerms('take a sorting algorithm called Majsort'), 'take a sorting algorithm called merge sort');
  assert.equal(T.fixTerms('if I say n square for a marchot'), 'if I say n squared for a merge sort');
  assert.equal(T.fixTerms('What is the definition of bigo?'), 'What is the definition of Big O?');
  assert.equal(T.fixTerms('how do you define an upper bond'), 'how do you define an upper bound');
  assert.equal(T.fixTerms('We went for a march and it was a big role for me'), 'We went for a march and it was a big role for me');
});
test('the other voice is removed from my line', () => {
  assert.equal(T.stripEcho('You are from Chennay or from different place? Actually I am sir from Kerala.', 'You are from Chennai or from different place?'), 'Actually I am sir from Kerala.');
  assert.equal(T.stripEcho('Or can you please unhide your video as well?', 'Can you please unhide your video as well?'), '');
  assert.equal(T.stripEcho('Sir, I am currently working in ABCT.', 'So are you working anywhere right now?'), 'Sir, I am currently working in ABCT.');
});
test('real interview questions are recognised', () => {
  for (const q of ['So you may give us a quick introduction about your profile, post which sir will take this up.', 'B.Tech is in which branch?', 'Now how would you teach', 'So what is the main function of your Big O?', 'What is an upper bound or how do you define an upper bound?', 'Which will take n squared, correct?', 'Are you passionate about research?', 'Why do you need that?', 'How come that you are in Chennai?', "Yeah, it's very simple. which textbook you refer to teach algorithms?"]) assert.ok(T.isQuestion(q), q);
  for (const q of ['Can you please unhide your video as well?', 'Thank you, Mr. Arun. Thanks for joining the call.', 'Thanks for the introduction.', 'The fundamentals should be very strong.', 'Okay, thank you.']) assert.ok(!T.isQuestion(q), q);
});
test('statements phrased as questions, and requests about the call', () => {
  assert.ok(T.isQuestion('You are from Chennai, or from a different place.'));
  assert.ok(!T.isQuestion('Can you please turn on your video as well?'));
  assert.ok(!T.isQuestion('You are doing well.'));
});
test('Hindi questions are recognised', () => {
  for (const q of ['आप अपने बारे में बताइए', 'मशीन लर्निंग क्या होता है', 'आप यहाँ क्यों आना चाहते हैं', 'आपने कौन सा प्रोजेक्ट किया है']) assert.ok(T.isQuestion(q), q);
  for (const q of ['ठीक है धन्यवाद', 'दीपक ने कंप्लेंट की है']) assert.ok(!T.isQuestion(q), q);
});
