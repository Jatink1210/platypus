'use strict';
const { DatabaseSync } = require('node:sqlite'), fs = require('fs'), path = require('path');

/** Opens the data file. If it is damaged, it is set aside and the newest good backup takes its place. */
function openStore(file) {
  const healthy = (f) => { let s; try { s = new Store(f); if (s.db.prepare('PRAGMA quick_check').get().quick_check !== 'ok') throw new Error('damaged'); return s; } catch { try { s?.close(); } catch {} return null; } };
  const good = healthy(file); if (good) return { store: good, repaired: false };
  const set = `${file}.damaged-${Date.now()}`;
  for (const end of ['', '-wal', '-shm']) if (fs.existsSync(file + end)) fs.renameSync(file + end, set + end);
  const dir = path.join(path.dirname(file), 'backups');
  for (const b of fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.db')).sort().reverse() : []) { fs.copyFileSync(path.join(dir, b), file); const s = healthy(file); if (s) return { store: s, repaired: 'backup' }; fs.rmSync(file, { force: true }); }
  return { store: new Store(file), repaired: 'empty' };
}

class Store {
  constructor(file) {
    const db = (this.db = new DatabaseSync(file));
    try { this.prepareTables(db); } catch (e) { try { db.close(); } catch {} throw e; } // let go of a damaged file so it can be moved aside
  }
  prepareTables(db) {
    db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS meetings(id INTEGER PRIMARY KEY, title TEXT, mode TEXT, started INTEGER, ended INTEGER, notes TEXT DEFAULT '', email TEXT DEFAULT '', pad TEXT DEFAULT '');
      CREATE TABLE IF NOT EXISTS lines(id INTEGER PRIMARY KEY, meeting INTEGER REFERENCES meetings(id) ON DELETE CASCADE, who TEXT, at INTEGER, text TEXT);
      CREATE INDEX IF NOT EXISTS lines_m ON lines(meeting);
      CREATE TABLE IF NOT EXISTS answers(id INTEGER PRIMARY KEY, meeting INTEGER REFERENCES meetings(id) ON DELETE CASCADE, at INTEGER, kind TEXT, q TEXT, a TEXT);
      CREATE TABLE IF NOT EXISTS docs(id INTEGER PRIMARY KEY, name TEXT, added INTEGER, chars INTEGER);
      CREATE VIRTUAL TABLE IF NOT EXISTS find USING fts5(text, kind UNINDEXED, ref UNINDEXED, tokenize='porter unicode61');`);
  }
  get(k, d) { const r = this.db.prepare('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : d; }
  set(k, v) { this.db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v)); }

  /** One backup a day, keeping the last five. */
  backup(dir) {
    fs.mkdirSync(dir, { recursive: true });
    const all = fs.readdirSync(dir).filter((x) => x.endsWith('.db')).sort(), name = `${new Date().toISOString().slice(0, 10)}.db`;
    if (all.includes(name) || !this.db.prepare('SELECT 1 FROM meetings LIMIT 1').get()) return false;
    const f = path.join(dir, name); this.db.prepare('VACUUM INTO ?').run(f);
    for (const old of [...all, name].slice(0, -5)) fs.rmSync(path.join(dir, old), { force: true });
    return true;
  }
  /** Meetings cut short by a crash or power cut are closed at their last line. */
  closeUnfinished() {
    this.db.exec('DELETE FROM meetings WHERE ended IS NULL AND id NOT IN (SELECT meeting FROM lines WHERE meeting IS NOT NULL)');
    return this.db.prepare('UPDATE meetings SET ended=(SELECT max(at) FROM lines WHERE meeting=meetings.id) WHERE ended IS NULL').run().changes;
  }

  startMeeting(title, mode) { return Number(this.db.prepare('INSERT INTO meetings(title,mode,started) VALUES(?,?,?)').run(title, mode, Date.now()).lastInsertRowid); }
  updateMeeting(id, f) {
    for (const k of ['title', 'ended', 'notes', 'email', 'pad']) if (f[k] !== undefined) this.db.prepare(`UPDATE meetings SET ${k}=? WHERE id=?`).run(f[k], id);
    if (f.notes !== undefined) { this.unindex('notes', id); this.index(f.notes, 'notes', id); }
  }
  addLine(meeting, who, text) {
    this.db.prepare('INSERT INTO lines(meeting,who,at,text) VALUES(?,?,?,?)').run(meeting, who, Date.now(), text);
    this.index(`${who === 'me' ? 'Me' : 'Them'}: ${text}`, 'line', meeting);
  }
  addAnswer(meeting, kind, q, a) { this.db.prepare('INSERT INTO answers(meeting,at,kind,q,a) VALUES(?,?,?,?,?)').run(meeting, Date.now(), kind, q, a); }
  recentAnswers(id) { return this.db.prepare('SELECT q,a FROM answers WHERE meeting=? ORDER BY id DESC LIMIT 4').all(id).reverse(); }
  meetings(q) {
    if (!q) return this.db.prepare('SELECT m.id,title,mode,started,ended,length(notes)>0 AS hasNotes,(SELECT count(*) FROM lines WHERE meeting=m.id) AS lines FROM meetings m ORDER BY started DESC LIMIT 300').all();
    const ids = [...new Set(this.search(q, ['line', 'notes'], 200).map((r) => Number(r.ref)))];
    const like = this.db.prepare('SELECT id FROM meetings WHERE title LIKE ?').all(`%${q}%`).map((r) => r.id);
    const want = new Set([...ids, ...like]);
    return this.meetings().filter((m) => want.has(m.id));
  }
  meeting(id) {
    const m = this.db.prepare('SELECT * FROM meetings WHERE id=?').get(id);
    if (!m) return null;
    return { ...m, lines: this.db.prepare('SELECT who,at,text FROM lines WHERE meeting=? ORDER BY id').all(id), answers: this.db.prepare('SELECT at,kind,q,a FROM answers WHERE meeting=? ORDER BY id').all(id) };
  }
  removeMeeting(id) { this.unindex('line', id); this.unindex('notes', id); this.db.prepare('DELETE FROM meetings WHERE id=?').run(id); }

  index(text, kind, ref) { if (text) this.db.prepare('INSERT INTO find(text,kind,ref) VALUES(?,?,?)').run(text, kind, String(ref)); }
  unindex(kind, ref) { this.db.prepare('DELETE FROM find WHERE kind=? AND ref=?').run(kind, String(ref)); }
  search(q, kinds, limit = 6) {
    const stop = new Set('the a an and or of to in on for is are was were be do does did what when where who how why which can could would should you your we our i me my it that this with about tell say said have has had from at by as not use used using did does thesis project platform dissertation work explain please module system'.split(' '));
    const words = [...new Set((q.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).filter((w) => !stop.has(w)))].slice(0, 24);
    if (!words.length) return [];
    return this.db.prepare(`SELECT text,kind,ref FROM find WHERE find MATCH ? AND kind IN (${kinds.map(() => '?').join(',')}) ORDER BY rank LIMIT ?`).all(words.map((w) => `"${w}"`).join(' OR '), ...kinds, limit);
  }

  addDoc(name, text) {
    const id = Number(this.db.prepare('INSERT INTO docs(name,added,chars) VALUES(?,?,?)').run(name, Date.now(), text.length).lastInsertRowid);
    for (const c of chunk(text)) this.index(c, 'doc', id);
    return id;
  }
  docs() { return this.db.prepare('SELECT * FROM docs ORDER BY added DESC').all(); }
  removeDoc(id) { this.unindex('doc', id); this.db.prepare('DELETE FROM docs WHERE id=?').run(id); }
  close() { this.db.close(); }
}

function chunk(text, size = 700) {
  const out = []; let cur = '';
  for (const p of text.replace(/\r/g, '').split(/\n{2,}|(?<=[.!?])\s+(?=[A-Z])/)) {
    const s = p.trim(); if (!s) continue;
    if (cur && cur.length + s.length > size) { out.push(cur); cur = ''; }
    cur += (cur ? ' ' : '') + s;
    while (cur.length > size * 1.6) { out.push(cur.slice(0, size)); cur = cur.slice(size - 80); }
  }
  if (cur) out.push(cur);
  return out;
}
module.exports = { Store, openStore, chunk };
