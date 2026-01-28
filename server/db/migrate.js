const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');

const DB = path.join(__dirname, '..', 'data.db');
if (!fs.existsSync(DB)) fs.writeFileSync(DB, '');

const db = new sqlite3.Database(DB);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    avatar TEXT,
    followers INTEGER DEFAULT 0,
    subscribers INTEGER DEFAULT 0,
    balance REAL DEFAULT 0,
    monthlyRevenue REAL DEFAULT 0,
    tier TEXT DEFAULT 'free',
    verified INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY,
    type TEXT,
    owner TEXT,
    config TEXT,
    created_at INTEGER
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT,
    payload TEXT,
    created_at INTEGER
  )`);
});

db.close(() => console.log('Migration complete'));
