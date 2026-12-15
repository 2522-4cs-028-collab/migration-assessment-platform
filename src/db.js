'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('customer','owner','reviewer')),
  active        INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf       TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id        INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone          TEXT,
  cnic           TEXT,
  date_of_birth  TEXT,
  city           TEXT,
  marital_status TEXT CHECK (marital_status IN ('single','married','divorced','widowed') OR marital_status IS NULL),
  dependents     INTEGER CHECK (dependents IS NULL OR dependents BETWEEN 0 AND 20),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS countries (
  id     INTEGER PRIMARY KEY,
  code   TEXT NOT NULL UNIQUE,
  name   TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
);

CREATE TABLE IF NOT EXISTS categories (
  id   INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pathways (
  id                  INTEGER PRIMARY KEY,
  country_id          INTEGER NOT NULL REFERENCES countries(id),
  category_id         INTEGER NOT NULL REFERENCES categories(id),
  name                TEXT NOT NULL,
  threshold_pct       REAL NOT NULL CHECK (threshold_pct BETWEEN 0 AND 100),
  source_url          TEXT,
  source_note         TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','verified')),
  retrieved_at        TEXT,
  active              INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  version             INTEGER NOT NULL DEFAULT 1,
  updated_at          TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (country_id, category_id)
);

CREATE TABLE IF NOT EXISTS criteria (
  id         INTEGER PRIMARY KEY,
  pathway_id INTEGER NOT NULL REFERENCES pathways(id) ON DELETE CASCADE,
  field      TEXT NOT NULL,
  label      TEXT NOT NULL,
  bands      TEXT NOT NULL,          -- JSON array of {min?, max?, points}
  weight     REAL NOT NULL DEFAULT 1 CHECK (weight > 0 AND weight <= 10),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
  id                INTEGER PRIMARY KEY,
  customer_id       INTEGER NOT NULL REFERENCES users(id),
  category_id       INTEGER NOT NULL REFERENCES categories(id),
  status            TEXT NOT NULL DEFAULT 'draft' CHECK (status IN
                      ('draft','payment_pending','submitted','under_review','info_requested',
                       'assessed','report_released','cancelled','rejected')),
  answers           TEXT NOT NULL DEFAULT '{}',   -- JSON of assessment fields
  fee_pkr           INTEGER,
  reviewer_id       INTEGER REFERENCES users(id),
  info_request_note TEXT,
  rejection_reason  TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
  submitted_at      TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id             INTEGER PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  doc_type       TEXT NOT NULL,
  original_name  TEXT NOT NULL,
  stored_name    TEXT NOT NULL UNIQUE,
  mime_type      TEXT NOT NULL,
  size_bytes     INTEGER NOT NULL CHECK (size_bytes > 0),
  uploaded_by    INTEGER NOT NULL REFERENCES users(id),
  uploaded_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id             INTEGER PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  amount_pkr     INTEGER NOT NULL CHECK (amount_pkr > 0),
  method         TEXT NOT NULL CHECK (method IN ('jazzcash','easypaisa','card')),
  status         TEXT NOT NULL CHECK (status IN ('success','failed')),
  reference      TEXT NOT NULL UNIQUE,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS criterion_scores (
  id              INTEGER PRIMARY KEY,
  application_id  INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  criterion_id    INTEGER NOT NULL REFERENCES criteria(id) ON DELETE CASCADE,
  suggested_points REAL NOT NULL,
  final_points    REAL NOT NULL,
  verified        INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0,1)),
  override_reason TEXT,
  reviewer_id     INTEGER REFERENCES users(id),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (application_id, criterion_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id             INTEGER PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  version        INTEGER NOT NULL,
  content        TEXT NOT NULL,     -- JSON: ranking, breakdown, comments
  status         TEXT NOT NULL CHECK (status IN ('draft','released','superseded')),
  created_by     INTEGER NOT NULL REFERENCES users(id),
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  released_by    INTEGER REFERENCES users(id),
  released_at    TEXT,
  UNIQUE (application_id, version)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         INTEGER PRIMARY KEY,
  actor_id   INTEGER REFERENCES users(id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  INTEGER,
  details    TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_applications_customer ON applications(customer_id);
CREATE INDEX IF NOT EXISTS idx_applications_reviewer ON applications(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_documents_application ON documents(application_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity, entity_id);
`;

function openDatabase(filePath) {
  if (filePath !== ':memory:') fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const db = new DatabaseSync(filePath);
  db.exec(SCHEMA);
  return db;
}

/** Run fn inside a transaction; rolls back on any thrown error. */
function transaction(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function audit(db, actorId, action, entity, entityId, details) {
  db.prepare('INSERT INTO audit_log (actor_id, action, entity, entity_id, details) VALUES (?,?,?,?,?)')
    .run(actorId ?? null, action, entity, entityId ?? null, details ? JSON.stringify(details) : null);
}

module.exports = { openDatabase, transaction, audit };
