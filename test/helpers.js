'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDatabase } = require('../src/db');
const { seedCatalog } = require('../src/seed-data');
const { createApp } = require('../src/app');
const auth = require('../src/services/auth');

/** Start a fresh app (in-memory DB, temp upload dir) on a random port. */
async function startTestServer() {
  const db = openDatabase(':memory:');
  seedCatalog(db);
  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-uploads-'));
  const app = createApp({ db, uploadDir });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    db, base, uploadDir,
    async close() { await new Promise((r) => server.close(r)); fs.rmSync(uploadDir, { recursive: true, force: true }); },
    createStaff(role, email, password = 'Passw0rd!x', fullName = `Test ${role}`) {
      return auth.createUser(db, { email, password, fullName, role });
    },
  };
}

/** Minimal browser-like client: keeps cookies, reads CSRF tokens from pages, does not follow redirects. */
class Client {
  constructor(base) { this.base = base; this.cookies = {}; this.csrf = null; }

  cookieHeader() { return Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; '); }

  store(res) {
    for (const c of res.headers.getSetCookie()) {
      const [pair, ...attrs] = c.split(';');
      const i = pair.indexOf('=');
      const name = pair.slice(0, i).trim();
      const value = pair.slice(i + 1).trim();
      const expired = attrs.some((a) => /expires=thu, 01 jan 1970/i.test(a)) || value === '';
      if (expired) delete this.cookies[name]; else this.cookies[name] = value;
    }
  }

  async get(url) {
    const res = await fetch(this.base + url, { headers: { cookie: this.cookieHeader() }, redirect: 'manual' });
    this.store(res);
    const text = await res.text();
    const m = text.match(/name="_csrf" value="([a-f0-9]+)"/);
    if (m) this.csrf = m[1];
    return { status: res.status, text, location: res.headers.get('location'), headers: res.headers };
  }

  async post(url, data = {}, { csrf = true } = {}) {
    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(data)) body.append(k, String(v));
    if (csrf && !('_csrf' in data)) body.append('_csrf', this.csrf || '');
    const res = await fetch(this.base + url, {
      method: 'POST', redirect: 'manual', body,
      headers: { cookie: this.cookieHeader(), 'content-type': 'application/x-www-form-urlencoded' },
    });
    this.store(res);
    const text = await res.text();
    const m = text.match(/name="_csrf" value="([a-f0-9]+)"/);
    if (m) this.csrf = m[1];
    return { status: res.status, text, location: res.headers.get('location') };
  }

  async upload(url, { docType, filename, mime, buffer }) {
    const fd = new FormData();
    fd.append('_csrf', this.csrf || '');
    fd.append('doc_type', docType);
    fd.append('file', new Blob([buffer], { type: mime }), filename);
    const res = await fetch(this.base + url, { method: 'POST', redirect: 'manual', body: fd, headers: { cookie: this.cookieHeader() } });
    this.store(res);
    return { status: res.status, text: await res.text(), location: res.headers.get('location') };
  }

  async login(email, password = 'Passw0rd!x') {
    await this.get('/login');
    const r = await this.post('/login', { email, password });
    await this.get('/'); // refresh csrf for the new session
    return r;
  }

  async signup(email, password = 'Passw0rd!x', fullName = 'Test Customer') {
    await this.get('/signup');
    const r = await this.post('/signup', { email, password, confirm: password, fullName });
    return r;
  }
}

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

const PROFILE = { phone: '03001234567', cnic: '35202-1234567-1', date_of_birth: '1998-05-10', city: 'Lahore', marital_status: 'single', dependents: '0' };
const SKILLED_ANSWERS = { education_level: '4', experience_years: '6', language_score: '7.5', age: '27', job_offer: '0', funds_pkr_lakh: '20' };

/** Customer signs up, fills profile, creates a skilled application with answers and one document. Returns app id. */
async function customerWithDraft(server, email) {
  const c = new Client(server.base);
  await c.signup(email);
  await c.get('/customer/profile');
  await c.post('/customer/profile', PROFILE);
  await c.get('/customer/applications/new');
  const cat = server.db.prepare("SELECT id FROM categories WHERE code = 'skilled'").get().id;
  const r = await c.post('/customer/applications', { category_id: cat });
  const appId = Number(r.location.match(/applications\/(\d+)/)[1]);
  await c.get(`/customer/applications/${appId}`);
  await c.post(`/customer/applications/${appId}/answers`, SKILLED_ANSWERS);
  await c.get(`/customer/applications/${appId}`);
  await c.upload(`/customer/applications/${appId}/documents`, { docType: 'passport', filename: 'passport.pdf', mime: 'application/pdf', buffer: PDF });
  return { c, appId };
}

/** Continue to a paid application (status submitted). */
async function customerWithPaidApp(server, email) {
  const { c, appId } = await customerWithDraft(server, email);
  await c.get(`/customer/applications/${appId}`);
  await c.post(`/customer/applications/${appId}/proceed`);
  await c.get(`/customer/applications/${appId}/payment`);
  await c.post(`/customer/applications/${appId}/payment`, { method: 'jazzcash', outcome: 'success' });
  return { c, appId };
}

module.exports = { startTestServer, Client, PDF, PNG, PROFILE, SKILLED_ANSWERS, customerWithDraft, customerWithPaidApp };
