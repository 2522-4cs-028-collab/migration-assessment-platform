'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, Client, customerWithDraft, customerWithPaidApp } = require('../helpers');

let server;
test.before(async () => {
  server = await startTestServer();
  server.createStaff('owner', 'owner@example.test');
  server.createStaff('reviewer', 'rev1@example.test');
  server.createStaff('reviewer', 'rev2@example.test');
});
test.after(async () => { await server.close(); });

test('TC-RBAC-01 anonymous users are redirected to login', async () => {
  for (const url of ['/customer', '/reviewer', '/owner', '/owner/config', '/documents/1']) {
    const r = await new Client(server.base).get(url);
    assert.equal(r.status, 302, url); assert.equal(r.location, '/login', url);
  }
});

test('TC-RBAC-02 each role is blocked from other roles\' pages', async () => {
  const cust = new Client(server.base); await cust.signup('rbac@example.test');
  const rev = new Client(server.base); await rev.login('rev1@example.test');
  const own = new Client(server.base); await own.login('owner@example.test');
  assert.equal((await cust.get('/owner')).status, 403);
  assert.equal((await cust.get('/reviewer')).status, 403);
  assert.equal((await cust.get('/owner/config')).status, 403);
  assert.equal((await rev.get('/owner')).status, 403);
  assert.equal((await rev.get('/customer')).status, 403);
  assert.equal((await own.get('/reviewer')).status, 403);
  assert.equal((await own.get('/customer')).status, 403);
  assert.equal((await cust.get('/customer')).status, 200);
  assert.equal((await rev.get('/reviewer')).status, 200);
  assert.equal((await own.get('/owner')).status, 200);
});

test('TC-RBAC-03 customer A cannot see or change customer B\'s application', async () => {
  const a = await customerWithDraft(server, 'a@example.test');
  const b = await customerWithDraft(server, 'b@example.test');
  assert.equal((await a.c.get(`/customer/applications/${b.appId}`)).status, 404);
  await a.c.get(`/customer/applications/${a.appId}`);
  const r = await a.c.post(`/customer/applications/${b.appId}/answers`, { age: '30' });
  assert.equal(r.status, 404);
  assert.equal((await a.c.post(`/customer/applications/${b.appId}/cancel`)).status, 404);
  assert.equal(server.db.prepare('SELECT status FROM applications WHERE id = ?').get(b.appId).status, 'draft');
});

test('TC-RBAC-04 customer A cannot download customer B\'s document', async () => {
  const a = await customerWithDraft(server, 'a2@example.test');
  const b = await customerWithDraft(server, 'b2@example.test');
  const docB = server.db.prepare('SELECT id FROM documents WHERE application_id = ?').get(b.appId).id;
  assert.equal((await a.c.get(`/documents/${docB}`)).status, 404);
  const own = await b.c.get(`/documents/${docB}`);
  assert.equal(own.status, 200);
  assert.match(own.text, /^%PDF/);
});

test('TC-RBAC-05 only the assigned reviewer sees an application and its documents; owner cannot download documents', async () => {
  const { appId } = await customerWithPaidApp(server, 'assign@example.test');
  const owner = new Client(server.base); await owner.login('owner@example.test');
  const rev1Id = server.db.prepare('SELECT id FROM users WHERE email = ?').get('rev1@example.test').id;
  await owner.get('/owner');
  await owner.post(`/owner/applications/${appId}/assign`, { reviewer_id: rev1Id });
  const docId = server.db.prepare('SELECT id FROM documents WHERE application_id = ?').get(appId).id;
  const r1 = new Client(server.base); await r1.login('rev1@example.test');
  const r2 = new Client(server.base); await r2.login('rev2@example.test');
  assert.equal((await r1.get(`/reviewer/applications/${appId}`)).status, 200);
  assert.equal((await r1.get(`/documents/${docId}`)).status, 200);
  assert.equal((await r2.get(`/reviewer/applications/${appId}`)).status, 404);
  assert.equal((await r2.get(`/documents/${docId}`)).status, 404);
  assert.equal((await owner.get(`/documents/${docId}`)).status, 403);
});

test('TC-RBAC-06 a reviewer cannot act on an application assigned to someone else', async () => {
  const { appId } = await customerWithPaidApp(server, 'other@example.test');
  const owner = new Client(server.base); await owner.login('owner@example.test');
  const rev1Id = server.db.prepare('SELECT id FROM users WHERE email = ?').get('rev1@example.test').id;
  await owner.get('/owner');
  await owner.post(`/owner/applications/${appId}/assign`, { reviewer_id: rev1Id });
  const r2 = new Client(server.base); await r2.login('rev2@example.test');
  await r2.get('/reviewer');
  assert.equal((await r2.post(`/reviewer/applications/${appId}/reject`, { reason: 'not mine to reject' })).status, 404);
  assert.equal((await r2.post(`/reviewer/applications/${appId}/complete`, { comments: 'trying to complete' })).status, 404);
  assert.equal(server.db.prepare('SELECT status FROM applications WHERE id = ?').get(appId).status, 'under_review');
});
