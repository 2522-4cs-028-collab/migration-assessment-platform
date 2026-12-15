'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, Client } = require('../helpers');

let server;
test.before(async () => { server = await startTestServer(); });
test.after(async () => { await server.close(); });

test('TC-AUTH-01 signup creates a customer, logs in and redirects to profile', async () => {
  const c = new Client(server.base);
  const r = await c.signup('alice@example.test');
  assert.equal(r.status, 302);
  assert.match(r.location, /\/customer\/profile/);
  const row = server.db.prepare('SELECT role, password_hash FROM users WHERE email = ?').get('alice@example.test');
  assert.equal(row.role, 'customer');
  assert.ok(row.password_hash.startsWith('scrypt$'), 'password is hashed');
  assert.ok(!row.password_hash.includes('Passw0rd'), 'plain password is not stored');
});

test('TC-AUTH-02 signup rejects duplicate email (case-insensitive)', async () => {
  await new Client(server.base).signup('dup@example.test');
  const r = await new Client(server.base).signup('DUP@example.test');
  assert.equal(r.status, 409);
  assert.match(r.text, /already exists/);
});

test('TC-AUTH-03 signup validates email, password length and confirmation', async () => {
  const c = new Client(server.base);
  await c.get('/signup');
  let r = await c.post('/signup', { email: 'not-an-email', password: 'Passw0rd!x', confirm: 'Passw0rd!x', fullName: 'X' });
  assert.equal(r.status, 400); assert.match(r.text, /valid email/);
  r = await c.post('/signup', { email: 'ok@example.test', password: 'short', confirm: 'short', fullName: 'X' });
  assert.equal(r.status, 400); assert.match(r.text, /at least 8/);
  r = await c.post('/signup', { email: 'ok2@example.test', password: 'Passw0rd!x', confirm: 'different1', fullName: 'X' });
  assert.equal(r.status, 400); assert.match(r.text, /do not match/);
});

test('TC-AUTH-04 login with correct password works; wrong password gives a generic error', async () => {
  server.createStaff('owner', 'boss@example.test');
  const good = new Client(server.base);
  const r1 = await good.login('boss@example.test');
  assert.equal(r1.status, 302); assert.equal(r1.location, '/owner');
  const bad = new Client(server.base);
  const r2 = await bad.login('boss@example.test', 'wrong-password');
  assert.equal(r2.status, 401); assert.match(r2.text, /Incorrect email or password/);
  const r3 = await new Client(server.base).login('nobody@example.test', 'whatever123');
  assert.equal(r3.status, 401); assert.match(r3.text, /Incorrect email or password/);
});

test('TC-AUTH-05 logout ends the session', async () => {
  const c = new Client(server.base);
  await c.signup('bob@example.test');
  await c.get('/customer');
  const r = await c.post('/logout');
  assert.equal(r.status, 302);
  const after = await c.get('/customer');
  assert.equal(after.status, 302); assert.equal(after.location, '/login');
});

test('TC-AUTH-06 public signup cannot create staff roles', async () => {
  const c = new Client(server.base);
  await c.get('/signup');
  await c.post('/signup', { email: 'sneaky@example.test', password: 'Passw0rd!x', confirm: 'Passw0rd!x', fullName: 'S', role: 'owner' });
  assert.equal(server.db.prepare('SELECT role FROM users WHERE email = ?').get('sneaky@example.test').role, 'customer');
});

test('TC-SEC-01 POST without CSRF token is rejected', async () => {
  const c = new Client(server.base);
  await c.signup('csrf@example.test');
  await c.get('/customer/profile');
  const r = await c.post('/customer/profile', { _csrf: 'bad', phone: '03001234567' });
  assert.equal(r.status, 403);
});

test('TC-SEC-02 security headers are set and session cookie is HttpOnly', async () => {
  const res = await fetch(`${server.base}/login`);
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  const c = new Client(server.base);
  await c.get('/signup');
  const body = new URLSearchParams({ email: 'cookie@example.test', password: 'Passw0rd!x', confirm: 'Passw0rd!x', fullName: 'C', _csrf: c.csrf });
  const r = await fetch(`${server.base}/signup`, { method: 'POST', body, redirect: 'manual', headers: { cookie: c.cookieHeader(), 'content-type': 'application/x-www-form-urlencoded' } });
  const sid = r.headers.getSetCookie().find((x) => x.startsWith('sid='));
  assert.ok(sid && /HttpOnly/i.test(sid) && /SameSite=Lax/i.test(sid));
});

test('TC-AUTH-07 deactivated reviewer cannot log in', async () => {
  const id = server.createStaff('reviewer', 'gone@example.test');
  server.db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(id);
  const r = await new Client(server.base).login('gone@example.test');
  assert.equal(r.status, 401);
});
