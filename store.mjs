import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

export function createStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), {recursive:true, mode:0o700});
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      country TEXT NOT NULL, role TEXT NOT NULL, consent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS answers (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL,
      answer TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0, week INTEGER NOT NULL
    );`);
  const insert = db.prepare('INSERT OR IGNORE INTO members(email,name,country,role) VALUES (?,?,?,?)');
  const answer = db.prepare('INSERT INTO answers(name,answer,week) VALUES (?,?,?)');
  return {
    join(data) {
      db.exec('BEGIN');
      try {
        const result = insert.run(data.email,data.name,data.country,data.role);
        if (result.changes && data.answer) answer.run(data.name,data.answer,currentWeek());
        db.exec('COMMIT');
      } catch (e) {db.exec('ROLLBACK'); throw e;}
    },
    addAnswer(name, text) { answer.run(name,text,currentWeek()); },
    publicAnswers() {
      return db.prepare('SELECT id,name,answer FROM answers WHERE approved=1 AND week=? ORDER BY id DESC LIMIT 20').all(currentWeek());
    },
    pending() {return db.prepare('SELECT id,name,answer FROM answers WHERE approved=0 ORDER BY id').all();},
    approve(id) {return db.prepare('UPDATE answers SET approved=1 WHERE id=?').run(id).changes;},
    close() {db.close();}
  };
}

export function currentWeek() { return Math.floor((Date.now() - Date.UTC(2027,0,4)) / 604800000); }
export function communityPrompt() {
  const questions = [
    'What are you working towards this month?',
    'What is one challenge you would like help with?',
    'What is one small step you took towards your goal?',
    'What would you tell someone starting your journey?'
  ];
  return questions[((currentWeek() % questions.length) + questions.length) % questions.length];
}

export function validate(input) {
  if (!input || typeof input !== 'object') return null;
  const clean = (value, max) => typeof value === 'string' && value.trim().length <= max ? value.trim() : null;
  const name = clean(input.name,60), email = clean(input.email,254)?.toLowerCase();
  const country = clean(input.country,80), answer = clean(input.answer ?? '',600);
  if (!name || !country || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !['member','mentor','both'].includes(input.role) || answer === null || input.consent !== true) return null;
  return {name,email,country,role:input.role,answer};
}
