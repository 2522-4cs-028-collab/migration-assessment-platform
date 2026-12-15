'use strict';
const crypto = require('node:crypto');
const { audit } = require('../db');

const SESSION_HOURS = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored).split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

function validateCredentials({ email, password, fullName }) {
  const errors = {};
  if (!email || !EMAIL_RE.test(String(email).trim()) || String(email).length > 254) errors.email = 'Enter a valid email address';
  if (!password || String(password).length < 8) errors.password = 'Password must be at least 8 characters';
  else if (String(password).length > 128) errors.password = 'Password must be at most 128 characters';
  if (fullName !== undefined && (!String(fullName).trim() || String(fullName).length > 100)) errors.fullName = 'Enter your full name (max 100 characters)';
  return errors;
}

/** Create a user. Throws { status: 409 } if the email exists. */
function createUser(db, { email, password, fullName, role }, actorId = null) {
  const normEmail = String(email).trim().toLowerCase();
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(normEmail)) {
    const err = new Error('An account with this email already exists');
    err.status = 409;
    throw err;
  }
  const info = db.prepare('INSERT INTO users (email, password_hash, full_name, role) VALUES (?,?,?,?)')
    .run(normEmail, hashPassword(String(password)), String(fullName).trim(), role);
  const id = Number(info.lastInsertRowid);
  audit(db, actorId ?? id, 'user.create', 'user', id, { role });
  return id;
}

/** Returns the user row on success, otherwise null (same answer for unknown email and wrong password). */
function authenticate(db, email, password) {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase());
  if (!user || !user.active || !verifyPassword(String(password || ''), user.password_hash)) {
    audit(db, user?.id ?? null, 'auth.login_failed', 'user', user?.id ?? null, null);
    return null;
  }
  audit(db, user.id, 'auth.login', 'user', user.id, null);
  return user;
}

function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const csrf = crypto.randomBytes(24).toString('hex');
  const expires = new Date(Date.now() + SESSION_HOURS * 3600 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, csrf, expires_at) VALUES (?,?,?,?)').run(token, userId, csrf, expires);
  return { token, csrf };
}

function getSession(db, token) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = db.prepare(`SELECT s.token, s.csrf, s.expires_at, u.id, u.email, u.full_name, u.role, u.active
                          FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`).get(token);
  if (!row) return null;
  if (row.expires_at < new Date().toISOString() || !row.active) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return { token: row.token, csrf: row.csrf, user: { id: row.id, email: row.email, fullName: row.full_name, role: row.role } };
}

function destroySession(db, token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

module.exports = { hashPassword, verifyPassword, validateCredentials, createUser, authenticate, createSession, getSession, destroySession };
