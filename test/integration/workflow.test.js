'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  startTestServer, Client, PDF, PNG, PROFILE, customerWithDraft, customerWithPaidApp,
} = require('../helpers');

let server;
let owner;
let reviewer;
let reviewerId;
test.before(async () => {
  server = await startTestServer();
  server.createStaff('owner', 'owner@example.test');
  reviewerId = server.createStaff('reviewer', 'rev@example.test', 'Passw0rd!x', 'Rita Reviewer');
  owner = new Client(server.base); await owner.login('owner@example.test');
  reviewer = new Client(server.base); await reviewer.login('rev@example.test');
});
test.after(async () => { await server.close(); });

const status = (id) => server.db.prepare('SELECT status FROM applications WHERE id = ?').get(id).status;

async function assign(appId) {
  await owner.get('/owner');
  return owner.post(`/owner/applications/${appId}/assign`, { reviewer_id: reviewerId });
}

test('TC-PROF-01 profile validates CNIC and phone, then saves', async () => {
  const c = new Client(server.base); await c.signup('prof@example.test');
  await c.get('/customer/profile');
  let r = await c.post('/customer/profile', { ...PROFILE, cnic: '123', phone: '12345' });
  assert.equal(r.status, 400); assert.match(r.text, /CNIC must look like/); assert.match(r.text, /Phone must look like/);
  r = await c.post('/customer/profile', PROFILE);
  assert.equal(r.status, 302);
});

test('TC-APP-01 a customer can create multiple applications; profile is required first', async () => {
  const c = new Client(server.base); await c.signup('multi@example.test');
  const r0 = await c.get('/customer/applications/new');
  assert.equal(r0.status, 302); assert.match(r0.location, /profile/);
  await c.get('/customer/profile'); await c.post('/customer/profile', PROFILE);
  await c.get('/customer/applications/new');
  const cats = server.db.prepare('SELECT id FROM categories ORDER BY id').all();
  await c.post('/customer/applications', { category_id: cats[0].id });
  await c.post('/customer/applications', { category_id: cats[1].id });
  const uid = server.db.prepare('SELECT id FROM users WHERE email = ?').get('multi@example.test').id;
  assert.equal(server.db.prepare('SELECT COUNT(*) n FROM applications WHERE customer_id = ?').get(uid).n, 2);
  const dash = await c.get('/customer');
  assert.match(dash.text, /Skilled work/); assert.match(dash.text, /Study/);
});

test('TC-APP-02 answers are validated against field ranges', async () => {
  const { c, appId } = await customerWithDraft(server, 'range@example.test');
  await c.get(`/customer/applications/${appId}`);
  const r = await c.post(`/customer/applications/${appId}/answers`, { age: '200', language_score: '7.3' });
  assert.equal(r.status, 400);
  assert.match(r.text, /Age \(years\) must be between 16 and 80/);
  assert.match(r.text, /steps of 0.5/);
});

test('TC-APP-03 cannot proceed to payment with incomplete answers or no documents', async () => {
  const c = new Client(server.base); await c.signup('incomplete@example.test');
  await c.get('/customer/profile'); await c.post('/customer/profile', PROFILE);
  await c.get('/customer/applications/new');
  const cat = server.db.prepare("SELECT id FROM categories WHERE code='study'").get().id;
  const r = await c.post('/customer/applications', { category_id: cat });
  const appId = Number(r.location.match(/(\d+)/)[1]);
  await c.get(`/customer/applications/${appId}`);
  let p = await c.post(`/customer/applications/${appId}/proceed`);
  assert.equal(p.status, 400); assert.match(p.text, /is required/);
  await c.post(`/customer/applications/${appId}/answers`, { education_level: '3', language_score: '6.5', admission_letter: '1', funds_pkr_lakh: '45', age: '22' });
  p = await c.post(`/customer/applications/${appId}/proceed`);
  assert.equal(p.status, 400); assert.match(p.text, /at least one supporting document/);
  assert.equal(status(appId), 'draft');
});

test('TC-DOC-01 upload accepts PDF/PNG and rejects other types, fake content and >5 MB', async () => {
  const { c, appId } = await customerWithDraft(server, 'docs@example.test');
  await c.get(`/customer/applications/${appId}`);
  let r = await c.upload(`/customer/applications/${appId}/documents`, { docType: 'degree', filename: 'deg.png', mime: 'image/png', buffer: PNG });
  assert.equal(r.status, 302);
  r = await c.upload(`/customer/applications/${appId}/documents`, { docType: 'degree', filename: 'evil.exe', mime: 'application/x-msdownload', buffer: Buffer.from('MZ....') });
  assert.equal(r.status, 400); assert.match(r.text, /Only PDF, JPG and PNG/);
  r = await c.upload(`/customer/applications/${appId}/documents`, { docType: 'degree', filename: 'fake.pdf', mime: 'application/pdf', buffer: Buffer.from('MZ not a pdf') });
  assert.equal(r.status, 400); assert.match(r.text, /does not match its type/);
  const big = Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024 + 10)]);
  r = await c.upload(`/customer/applications/${appId}/documents`, { docType: 'degree', filename: 'big.pdf', mime: 'application/pdf', buffer: big });
  assert.equal(r.status, 400); assert.match(r.text, /larger than 5 MB/);
  assert.equal(server.db.prepare('SELECT COUNT(*) n FROM documents WHERE application_id = ?').get(appId).n, 2);
});

test('TC-DOC-02 upload without CSRF token is rejected', async () => {
  const { c, appId } = await customerWithDraft(server, 'doccsrf@example.test');
  c.csrf = 'wrong';
  const r = await c.upload(`/customer/applications/${appId}/documents`, { docType: 'degree', filename: 'a.pdf', mime: 'application/pdf', buffer: PDF });
  assert.equal(r.status, 403);
});

test('TC-PAY-01 failed mock payment keeps status Payment Pending and records the attempt; retry succeeds', async () => {
  const { c, appId } = await customerWithDraft(server, 'payfail@example.test');
  await c.get(`/customer/applications/${appId}`);
  await c.post(`/customer/applications/${appId}/proceed`);
  assert.equal(status(appId), 'payment_pending');
  await c.get(`/customer/applications/${appId}/payment`);
  const f = await c.post(`/customer/applications/${appId}/payment`, { method: 'easypaisa', outcome: 'failure' });
  assert.equal(f.status, 402); assert.match(f.text, /Payment failed/);
  assert.equal(status(appId), 'payment_pending');
  const s = await c.post(`/customer/applications/${appId}/payment`, { method: 'card', outcome: 'success' });
  assert.equal(s.status, 302);
  assert.equal(status(appId), 'submitted');
  const pays = server.db.prepare('SELECT status, amount_pkr FROM payments WHERE application_id = ? ORDER BY id').all(appId);
  assert.deepEqual(pays.map((p) => p.status), ['failed', 'success']);
  assert.equal(pays[1].amount_pkr, 15000);
});

test('TC-PAY-02 after payment the customer can no longer edit or cancel, and cannot pay twice', async () => {
  const { c, appId } = await customerWithPaidApp(server, 'paid@example.test');
  await c.get(`/customer/applications/${appId}`);
  assert.equal((await c.post(`/customer/applications/${appId}/answers`, { age: '40' })).status, 409);
  assert.equal((await c.post(`/customer/applications/${appId}/cancel`)).status, 409);
  assert.equal((await c.post(`/customer/applications/${appId}/payment`, { method: 'card', outcome: 'success' })).status, 409);
});

test('TC-PAY-03 fee is configurable by the owner and is captured when moving to payment', async () => {
  await owner.get('/owner/config');
  let r = await owner.post('/owner/config/fee', { fee_pkr: '50' });
  assert.equal(r.status, 400);
  r = await owner.post('/owner/config/fee', { fee_pkr: '20000' });
  assert.equal(r.status, 302);
  const { c, appId } = await customerWithDraft(server, 'fee@example.test');
  await c.get(`/customer/applications/${appId}`);
  await c.post(`/customer/applications/${appId}/proceed`);
  assert.equal(server.db.prepare('SELECT fee_pkr FROM applications WHERE id = ?').get(appId).fee_pkr, 20000);
  await owner.post('/owner/config/fee', { fee_pkr: '15000' });
});

test('TC-WF-01 cancel is allowed before payment', async () => {
  const { c, appId } = await customerWithDraft(server, 'cancel@example.test');
  await c.get(`/customer/applications/${appId}`);
  await c.post(`/customer/applications/${appId}/cancel`);
  assert.equal(status(appId), 'cancelled');
});

test('TC-WF-02 end-to-end: pay, assign, verify, override with reason, complete, release, customer sees report', async () => {
  const { c, appId } = await customerWithPaidApp(server, 'e2e@example.test');
  // Report is not visible before release
  assert.equal((await c.get(`/customer/applications/${appId}/report`)).status, 404);

  const a = await assign(appId);
  assert.equal(a.status, 302);
  assert.equal(status(appId), 'under_review');

  const page = await reviewer.get(`/reviewer/applications/${appId}`);
  assert.equal(page.status, 200);
  assert.match(page.text, /Canada/); assert.match(page.text, /Italy/);

  // Verify every criterion at the suggested score
  const rows = server.db.prepare('SELECT criterion_id, suggested_points FROM criterion_scores WHERE application_id = ?').all(appId);
  assert.equal(rows.length, 7 * 6, '7 countries x 6 skilled criteria');
  const form = {};
  for (const r of rows) { form[`c[k${r.criterion_id}][final]`] = r.suggested_points; form[`c[k${r.criterion_id}][verified]`] = '1'; form[`c[k${r.criterion_id}][reason]`] = ''; }

  // Override without reason is refused
  const target = rows.find((r) => r.suggested_points > 0);
  const bad = { ...form, [`c[k${target.criterion_id}][final]`]: target.suggested_points - 1 };
  let r = await reviewer.post(`/reviewer/applications/${appId}/scores`, bad);
  assert.equal(r.status, 400); assert.match(r.text, /reason/);

  // Override with reason is accepted and audit-logged
  const good = { ...bad, [`c[k${target.criterion_id}][reason]`]: 'Certificate shows a lower band' };
  r = await reviewer.post(`/reviewer/applications/${appId}/scores`, good);
  assert.equal(r.status, 302);
  const ov = server.db.prepare("SELECT * FROM audit_log WHERE action = 'score.override' AND entity_id = ?").get(appId);
  assert.ok(ov, 'override audited'); assert.match(ov.details, /Certificate shows a lower band/);

  // Completing requires comments
  await reviewer.get(`/reviewer/applications/${appId}`);
  r = await reviewer.post(`/reviewer/applications/${appId}/complete`, { comments: 'short' });
  assert.equal(r.status, 400);
  r = await reviewer.post(`/reviewer/applications/${appId}/complete`, { comments: 'Strong profile; improve IELTS to 8 for better results.' });
  assert.equal(r.status, 302);
  assert.equal(status(appId), 'assessed');

  // Still not visible to customer before release
  assert.equal((await c.get(`/customer/applications/${appId}/report`)).status, 404);

  // Release requires confirmation
  const preview = await reviewer.get(`/reviewer/applications/${appId}/report`);
  assert.match(preview.text, /Draft report/);
  const version = preview.text.match(/name="version" value="(\d+)"/)[1];
  r = await reviewer.post(`/reviewer/applications/${appId}/release`, { version });
  assert.equal(r.status, 400); assert.match(r.text, /confirmation/);
  r = await reviewer.post(`/reviewer/applications/${appId}/release`, { version, confirm: 'yes' });
  assert.equal(r.status, 302);
  assert.equal(status(appId), 'report_released');

  const rep = await c.get(`/customer/applications/${appId}/report`);
  assert.equal(rep.status, 200);
  assert.match(rep.text, /Top recommended destinations/);
  assert.match(rep.text, /Strong profile/);
  assert.match(rep.text, /does not guarantee/);
  assert.ok(server.db.prepare("SELECT 1 FROM audit_log WHERE action = 'report.release' AND entity_id = ?").get(appId));

  // Released report is final
  assert.equal((await reviewer.post(`/reviewer/applications/${appId}/reopen`)).status, 409);
});

test('TC-WF-03 info request loop: reviewer asks, customer edits and resubmits', async () => {
  const { c, appId } = await customerWithPaidApp(server, 'info@example.test');
  await assign(appId);
  await reviewer.get(`/reviewer/applications/${appId}`);
  let r = await reviewer.post(`/reviewer/applications/${appId}/request-info`, { note: 'no' });
  assert.equal(r.status, 400);
  r = await reviewer.post(`/reviewer/applications/${appId}/request-info`, { note: 'Please upload your IELTS certificate.' });
  assert.equal(status(appId), 'info_requested');
  const page = await c.get(`/customer/applications/${appId}`);
  assert.match(page.text, /Please upload your IELTS certificate/);
  r = await c.upload(`/customer/applications/${appId}/documents`, { docType: 'language_test', filename: 'ielts.pdf', mime: 'application/pdf', buffer: PDF });
  assert.equal(r.status, 302);
  await c.get(`/customer/applications/${appId}`);
  await c.post(`/customer/applications/${appId}/answers`, { education_level: '4', experience_years: '6', language_score: '8', age: '27', job_offer: '0', funds_pkr_lakh: '20' });
  await c.get(`/customer/applications/${appId}`);
  await c.post(`/customer/applications/${appId}/resubmit`);
  assert.equal(status(appId), 'under_review');
});

test('TC-WF-04 reviewer can reject with a mandatory reason; customer sees it', async () => {
  const { c, appId } = await customerWithPaidApp(server, 'reject@example.test');
  await assign(appId);
  await reviewer.get(`/reviewer/applications/${appId}`);
  let r = await reviewer.post(`/reviewer/applications/${appId}/reject`, { reason: '' });
  assert.equal(r.status, 400);
  r = await reviewer.post(`/reviewer/applications/${appId}/reject`, { reason: 'Documents appear altered.' });
  assert.equal(status(appId), 'rejected');
  assert.match((await c.get(`/customer/applications/${appId}`)).text, /Documents appear altered/);
});

test('TC-WF-05 report cannot be released while under review (no skipping assessment)', async () => {
  const { appId } = await customerWithPaidApp(server, 'skip@example.test');
  await assign(appId);
  await reviewer.get(`/reviewer/applications/${appId}`);
  const r = await reviewer.post(`/reviewer/applications/${appId}/release`, { version: '1', confirm: 'yes' });
  assert.equal(r.status, 409);
  assert.equal(status(appId), 'under_review');
});

test('TC-WF-06 reopening supersedes the draft; releasing a stale version is refused', async () => {
  const { appId } = await customerWithPaidApp(server, 'stale@example.test');
  await assign(appId);
  await reviewer.get(`/reviewer/applications/${appId}`);
  await reviewer.post(`/reviewer/applications/${appId}/complete`, { comments: 'First draft of the comments.' });
  await reviewer.get(`/reviewer/applications/${appId}/report`);
  await reviewer.post(`/reviewer/applications/${appId}/reopen`);
  assert.equal(status(appId), 'under_review');
  await reviewer.get(`/reviewer/applications/${appId}`);
  await reviewer.post(`/reviewer/applications/${appId}/complete`, { comments: 'Second draft of the comments.' });
  await reviewer.get(`/reviewer/applications/${appId}/report`);
  const r = await reviewer.post(`/reviewer/applications/${appId}/release`, { version: '1', confirm: 'yes' });
  assert.equal(r.status, 400); assert.match(r.text, /changed since you opened it/);
  const versions = server.db.prepare('SELECT version, status FROM reports WHERE application_id = ? ORDER BY version').all(appId);
  assert.deepEqual(versions.map((v) => v.status), ['superseded', 'draft']);
});

test('TC-OWN-01 owner dashboard shows totals for done and in-process assessments', async () => {
  const page = await owner.get('/owner');
  assert.equal(page.status, 200);
  const s = require('../../src/services/applications').ownerStats(server.db);
  assert.ok(s.done >= 1, 'at least the e2e application is done');
  assert.ok(s.inProcess >= 1);
  assert.match(page.text, new RegExp(`<span>Completed</span>(?:<span class="kpi-go">[\\s\\S]*?</span>)?</span><b>${s.done}</b>`));
  assert.match(page.text, new RegExp(`<span>In process</span>(?:<span class="kpi-go">[\\s\\S]*?</span>)?</span><b>${s.inProcess}</b>`));
});

test('TC-OWN-02 owner creates and deactivates a reviewer account', async () => {
  await owner.get('/owner/reviewers');
  let r = await owner.post('/owner/reviewers', { fullName: 'New Rev', email: 'newrev@example.test', password: 'Passw0rd!x' });
  assert.equal(r.status, 302);
  const nr = new Client(server.base);
  assert.equal((await nr.login('newrev@example.test')).status, 302);
  const id = server.db.prepare('SELECT id FROM users WHERE email = ?').get('newrev@example.test').id;
  await owner.get('/owner/reviewers');
  await owner.post(`/owner/reviewers/${id}/toggle`);
  assert.equal((await nr.get('/reviewer')).status, 302, 'session ended on deactivation');
});

test('TC-CFG-01 score configuration validates input, versions the pathway and audits the change', async () => {
  const p = server.db.prepare("SELECT p.id, p.version FROM pathways p JOIN countries c ON c.id=p.country_id JOIN categories k ON k.id=p.category_id WHERE c.code='CA' AND k.code='skilled'").get();
  const crit = server.db.prepare("SELECT id FROM criteria WHERE pathway_id = ? AND field = 'language_score'").get(p.id);
  const page = await owner.get(`/owner/config/pathways/${p.id}`);
  assert.equal(page.status, 200);
  let r = await owner.post(`/owner/config/pathways/${p.id}`, {
    threshold_pct: '150', active: '1', verification_status: 'unverified', source_url: '', source_note: '', retrieved_at: '',
    [`c[k${crit.id}][weight]`]: '1', [`c[k${crit.id}][bands]`]: '[{"min":7,"points":20}]',
  });
  assert.equal(r.status, 400); assert.match(r.text, /Threshold must be between 0 and 100/);
  r = await owner.post(`/owner/config/pathways/${p.id}`, {
    threshold_pct: '60', active: '1', verification_status: 'verified', source_url: '', retrieved_at: '',
    [`c[k${crit.id}][weight]`]: '1', [`c[k${crit.id}][bands]`]: 'not json',
  });
  assert.equal(r.status, 400); assert.match(r.text, /not valid JSON/); assert.match(r.text, /source link and a retrieved date/);
  r = await owner.post(`/owner/config/pathways/${p.id}`, {
    threshold_pct: '60', active: '1', verification_status: 'unverified', source_url: 'https://www.canada.ca/', retrieved_at: '2026-12-15', source_note: 'test',
    [`c[k${crit.id}][weight]`]: '2', [`c[k${crit.id}][bands]`]: '[{"min":8,"points":30},{"min":7,"points":20}]',
  });
  assert.equal(r.status, 302);
  const after = server.db.prepare('SELECT version, threshold_pct FROM pathways WHERE id = ?').get(p.id);
  assert.equal(after.version, p.version + 1); assert.equal(after.threshold_pct, 60);
  const c = server.db.prepare('SELECT weight, bands FROM criteria WHERE id = ?').get(crit.id);
  assert.equal(c.weight, 2); assert.deepEqual(JSON.parse(c.bands), [{ min: 8, points: 30 }, { min: 7, points: 20 }]);
  assert.ok(server.db.prepare("SELECT 1 FROM audit_log WHERE action='config.pathway_update' AND entity_id = ?").get(p.id));
});

test('TC-CFG-02 customers and reviewers cannot change scoring configuration', async () => {
  const c = new Client(server.base); await c.signup('cfg@example.test');
  await c.get('/customer');
  assert.equal((await c.post('/owner/config/fee', { fee_pkr: '1000' })).status, 403);
  await reviewer.get('/reviewer');
  assert.equal((await reviewer.post('/owner/config/pathways/1', { threshold_pct: '0' })).status, 403);
});

test('TC-SCORE-01 suggested scores in the app match a hand-computed example', async () => {
  // Germany skilled (unchanged sample): weights education 1.5, language 0.5, others 1.
  // Answers: education 4 -> 22/25; experience 6 -> 15/20; language 7.5 -> 20/25; age 27 -> 20/20; job offer 0 -> 0/15; funds 20 -> 6/10
  // suggested % = (22*1.5 + 15 + 20*0.5 + 20 + 0 + 6) / (25*1.5 + 20 + 25*0.5 + 20 + 15 + 10) = 84 / 115 = 73.0%
  const { appId } = await customerWithPaidApp(server, 'math@example.test');
  await assign(appId);
  const page = await reviewer.get(`/reviewer/applications/${appId}`);
  assert.match(page.text, /<b>Germany<\/b> – final 0% \(system suggestion 73%, threshold 50%\)/);
});

test('TC-OWN-03 owner can open application details (with history) and the audit log', async () => {
  const appId = server.db.prepare("SELECT id FROM applications WHERE status = 'report_released' LIMIT 1").get().id;
  const d = await owner.get(`/owner/applications/${appId}`);
  assert.equal(d.status, 200);
  assert.match(d.text, /report\.release/);
  assert.doesNotMatch(d.text, /href="\/documents\//, 'owner page has no document links');
  const a = await owner.get('/owner/audit');
  assert.equal(a.status, 200);
  assert.match(a.text, /score\.override/);
  const cfg = await owner.get('/owner/config');
  assert.equal(cfg.status, 200);
  assert.match(cfg.text, /illustrative samples, not official/);
});
