'use strict';
const express = require('express');
const multer = require('multer');
const { requireRole, checkCsrfAfterUpload } = require('../app');
const apps = require('../services/applications');
const catalog = require('../services/catalog');
const assessment = require('../services/assessment');
const { FIELDS, CATEGORY_FIELDS } = require('../domain/fields');
const { audit } = require('../db');

const router = express.Router();
router.use(requireRole('customer'));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: apps.MAX_UPLOAD_BYTES, files: 1, fields: 10 } });

function getProfile(db, userId) {
  return db.prepare('SELECT * FROM customer_profiles WHERE user_id = ?').get(userId) || {};
}

function validateProfile(b) {
  const errors = {};
  const v = {
    phone: String(b.phone || '').trim(),
    cnic: String(b.cnic || '').trim(),
    date_of_birth: String(b.date_of_birth || '').trim(),
    city: String(b.city || '').trim(),
    marital_status: String(b.marital_status || '').trim(),
    dependents: String(b.dependents ?? '').trim(),
  };
  if (!/^03\d{9}$/.test(v.phone)) errors.phone = 'Phone must look like 03001234567';
  if (!/^\d{5}-\d{7}-\d$/.test(v.cnic)) errors.cnic = 'CNIC must look like 12345-1234567-1';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date_of_birth) || Number.isNaN(Date.parse(v.date_of_birth)) || v.date_of_birth > new Date().toISOString().slice(0, 10)) {
    errors.date_of_birth = 'Enter a valid date of birth';
  }
  if (!v.city || v.city.length > 80) errors.city = 'Enter your city';
  if (!['single', 'married', 'divorced', 'widowed'].includes(v.marital_status)) errors.marital_status = 'Choose marital status';
  if (!/^\d{1,2}$/.test(v.dependents) || Number(v.dependents) > 20) errors.dependents = 'Dependents must be 0–20';
  return { values: v, errors };
}

router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const list = apps.listForCustomer(db, req.user.id);
  const counts = list.reduce((m, a) => { m[a.status] = (m[a.status] || 0) + 1; return m; }, {});
  res.render('customer/dashboard', { applications: list, counts, hasProfile: Boolean(getProfile(db, req.user.id).cnic) });
});

router.get('/profile', (req, res) => {
  res.render('customer/profile', { values: getProfile(req.app.locals.db, req.user.id), errors: {} });
});

router.post('/profile', (req, res) => {
  const db = req.app.locals.db;
  const { values, errors } = validateProfile(req.body);
  if (Object.keys(errors).length) return res.status(400).render('customer/profile', { values, errors });
  db.prepare(`INSERT INTO customer_profiles (user_id, phone, cnic, date_of_birth, city, marital_status, dependents, updated_at)
              VALUES (?,?,?,?,?,?,?,datetime('now'))
              ON CONFLICT(user_id) DO UPDATE SET phone=excluded.phone, cnic=excluded.cnic, date_of_birth=excluded.date_of_birth,
              city=excluded.city, marital_status=excluded.marital_status, dependents=excluded.dependents, updated_at=excluded.updated_at`)
    .run(req.user.id, values.phone, values.cnic, values.date_of_birth, values.city, values.marital_status, Number(values.dependents));
  audit(db, req.user.id, 'profile.update', 'user', req.user.id, null);
  res.redirect('/customer?msg=Profile saved.');
});

router.get('/applications/new', (req, res) => {
  const db = req.app.locals.db;
  if (!getProfile(db, req.user.id).cnic) return res.redirect('/customer/profile?msg=Please complete your profile first.');
  res.render('customer/new', { categories: catalog.listCategories(db), fee: catalog.getFee(db), error: null });
});

router.post('/applications', (req, res) => {
  const db = req.app.locals.db;
  if (!getProfile(db, req.user.id).cnic) return res.redirect('/customer/profile?msg=Please complete your profile first.');
  try {
    const id = apps.createApplication(db, req.user.id, req.body.category_id);
    res.redirect(`/customer/applications/${id}?msg=Application created. Fill in your details and upload documents.`);
  } catch (e) {
    if (e.status === 400) return res.status(400).render('customer/new', { categories: catalog.listCategories(db), fee: catalog.getFee(db), error: e.message });
    throw e;
  }
});

function renderApplication(req, res, app, extra = {}) {
  const db = req.app.locals.db;
  res.status(extra.status || 200).render('customer/application', {
    app,
    fields: CATEGORY_FIELDS[app.category_code].map((f) => ({ name: f, ...FIELDS[f] })),
    documents: apps.documentsFor(db, app.id),
    payments: apps.paymentsFor(db, app.id),
    docTypes: apps.DOC_TYPES,
    canEdit: apps.canUpload(req.user, app),
    fee: app.fee_pkr || catalog.getFee(db),
    errors: extra.errors || {},
    values: extra.values || app.answers,
  });
}

router.get('/applications/:id', (req, res) => {
  const app = apps.getApplicationFor(req.app.locals.db, req.user, req.params.id);
  renderApplication(req, res, app);
});

router.post('/applications/:id/answers', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { errors } = apps.saveAnswers(db, req.user, app, req.body);
  if (Object.keys(errors).length) return renderApplication(req, res, app, { errors, values: req.body, status: 400 });
  res.redirect(`/customer/applications/${app.id}?msg=Details saved.`);
});

router.post('/applications/:id/documents', upload.single('file'), checkCsrfAfterUpload, (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { error } = apps.addDocument(db, req.app.locals.uploadDir, req.user, app, req.file, req.body.doc_type);
  if (error) return renderApplication(req, res, app, { errors: { upload: error }, status: 400 });
  res.redirect(`/customer/applications/${app.id}?msg=Document uploaded.`);
});

router.post('/applications/:id/documents/:docId/delete', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  apps.deleteDocument(db, req.app.locals.uploadDir, req.user, app, req.params.docId);
  res.redirect(`/customer/applications/${app.id}?msg=Document removed.`);
});

router.post('/applications/:id/proceed', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { errors } = apps.proceedToPayment(db, req.user, app);
  if (Object.keys(errors).length) return renderApplication(req, res, app, { errors, status: 400 });
  res.redirect(`/customer/applications/${app.id}/payment`);
});

router.get('/applications/:id/payment', (req, res) => {
  const app = apps.getApplicationFor(req.app.locals.db, req.user, req.params.id);
  if (app.status !== 'payment_pending') return res.redirect(`/customer/applications/${app.id}`);
  res.render('customer/payment', { app, error: null });
});

router.post('/applications/:id/payment', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const result = apps.pay(db, req.user, app, { method: req.body.method, outcome: req.body.outcome });
  if (!result.ok) return res.status(402).render('customer/payment', { app, error: result.error });
  res.redirect(`/customer/applications/${app.id}?msg=Payment successful (${result.reference}). Your application has been submitted for review.`);
});

router.post('/applications/:id/back-to-draft', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  apps.backToDraft(db, req.user, app);
  res.redirect(`/customer/applications/${app.id}?msg=Back to draft. You can edit your application.`);
});

router.post('/applications/:id/cancel', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  apps.cancel(db, req.user, app);
  res.redirect('/customer?msg=Application cancelled.');
});

router.post('/applications/:id/resubmit', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { errors } = apps.resubmit(db, req.user, app);
  if (Object.keys(errors).length) return renderApplication(req, res, app, { errors, status: 400 });
  res.redirect(`/customer/applications/${app.id}?msg=Sent back to your reviewer.`);
});

router.get('/applications/:id/report', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const report = assessment.releasedReportFor(db, req.user, app);
  res.render('report', { app, report, preview: false });
});

module.exports = router;
