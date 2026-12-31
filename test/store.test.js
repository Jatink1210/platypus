const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { openStore } = require('../src/main/store');
test('a damaged data file is replaced by the latest backup, and kept aside', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'store-')), f = path.join(d, 'undertone.db');
  let { store } = openStore(f); const id = store.startMeeting('Kept', 'general'); store.addLine(id, 'them', 'Hello there'); assert.ok(store.backup(path.join(d, 'backups'))); store.close();
  fs.writeFileSync(f, Buffer.alloc(20000, 7)); for (const e of ['-wal', '-shm']) fs.rmSync(f + e, { force: true });
  const r = openStore(f); assert.equal(r.repaired, 'backup'); assert.equal(r.store.meetings()[0].title, 'Kept'); assert.ok(fs.readdirSync(d).some((x) => x.includes('.damaged-'))); r.store.close();
  fs.rmSync(d, { recursive: true, force: true });
});
test('meetings cut short are closed, empty ones are cleared, five backups are kept', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'store-')), { store } = openStore(path.join(d, 'a.db'));
  const a = store.startMeeting('Cut short', 'general'); store.addLine(a, 'me', 'Hi'); store.startMeeting('Empty', 'general'); store.closeUnfinished();
  assert.deepEqual(store.meetings().map((m) => [m.title, m.ended > 0]), [['Cut short', true]]);
  const b = path.join(d, 'b'); fs.mkdirSync(b); for (const n of [1, 2, 3, 4, 5, 6]) fs.writeFileSync(path.join(b, `2020-01-0${n}.db`), ''); store.backup(b); assert.equal(fs.readdirSync(b).length, 5); assert.equal(store.backup(b), false); store.close(); fs.rmSync(d, { recursive: true, force: true });
});
