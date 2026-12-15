'use strict';
const express = require('express');
const { requireRole } = require('../app');
const apps = require('../services/applications');
const catalog = require('../services/catalog');
const auth = require('../services/auth');
const assessment = require('../services/assessment');
const { STATUS } = require('../domain/workflow');
const { FIELDS, CATEGORY_FIELDS, displayValue } = require('../domain/fields');
const { audit } = require('../db');

const router = express.Router();
router.use(requireRole('owner'));

function activeReviewers(db) {
  return db.prepare("SELECT id, full_name, email FROM users WHERE role = 'reviewer' AND active = 1 ORDER BY full_name").all();
}

router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const status = STATUS[req.query.status] ? req.query.status : null;
  res.render('owner/dashboard', {
    stats: apps.ownerStats(db),
    applications: apps.listAll(db, { status }),
    reviewers: activeReviewers(db),
    filter: status,
  });
});

router.get('/applications/:id', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { results, ranking } = assessment.buildResults(db, app);
  res.render('owner/application', {
    app,
    answers: CATEGORY_FIELDS[app.category_code].map((f) => ({ label: FIELDS[f].label, value: displayValue(f, app.answers[f]) })),
    documentCount: apps.documentsFor(db, app.id).length,
    payments: apps.paymentsFor(db, app.id),
    reviewers: activeReviewers(db),
    results, ranking,
    history: db.prepare(`SELECT l.*, u.full_name AS actor FROM audit_log l LEFT JOIN users u ON u.id = l.actor_id
                         WHERE l.entity = 'application' AND l.entity_id = ? ORDER BY l.id`).all(app.id),
  });
});

router.post('/applications/:id/assign', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { error } = apps.assignReviewer(db, req.user, app, req.body.reviewer_id);
  const back = req.body.back === 'detail' ? `/owner/applications/${app.id}` : '/owner';
  res.redirect(`${back}?msg=${encodeURIComponent(error || `Reviewer assigned to application ${app.id}.`)}`);
});

router.get('/config', (req, res) => {
  const db = req.app.locals.db;
  res.render('owner/config', { fee: catalog.getFee(db), feeError: null, pathways: catalog.listPathways(db), categories: catalog.listCategories(db) });
});

router.post('/config/fee', (req, res) => {
  const db = req.app.locals.db;
  const { error } = catalog.setFee(db, req.user.id, req.body.fee_pkr);
  if (error) return res.status(400).render('owner/config', { fee: req.body.fee_pkr, feeError: error, pathways: catalog.listPathways(db), categories: catalog.listCategories(db) });
  res.redirect('/owner/config?msg=Assessment fee updated.');
});

router.get('/config/pathways/:id', (req, res) => {
  const p = catalog.getPathway(req.app.locals.db, req.params.id);
  if (!p) return res.status(404).render('error', { status: 404, message: 'Pathway not found' });
  res.render('owner/pathway', { p, errors: {}, fields: FIELDS, input: null });
});

router.post('/config/pathways/:id', (req, res) => {
  const db = req.app.locals.db;
  // Form keys are "k<criterionId>" so the body parser never turns them into arrays.
  const criteria = Object.entries(req.body.c || {}).map(([id, v]) => ({ id: id.replace(/^k/, ''), weight: v.weight, bands: v.bands }));
  const { errors } = catalog.updatePathway(db, req.user.id, req.params.id, { ...req.body, active: req.body.active === '1', criteria });
  if (Object.keys(errors).length) {
    return res.status(400).render('owner/pathway', { p: catalog.getPathway(db, req.params.id), errors, fields: FIELDS, input: req.body });
  }
  res.redirect(`/owner/config/pathways/${req.params.id}?msg=Scoring rules saved (new version).`);
});

router.get('/reviewers', (req, res) => {
  const db = req.app.locals.db;
  res.render('owner/reviewers', {
    reviewers: db.prepare(`SELECT u.id, u.full_name, u.email, u.active, u.created_at,
                           (SELECT COUNT(*) FROM applications a WHERE a.reviewer_id = u.id AND a.status IN ('under_review','info_requested','assessed')) AS open_count
                           FROM users u WHERE u.role = 'reviewer' ORDER BY u.full_name`).all(),
    errors: {}, values: {},
  });
});

router.post('/reviewers', (req, res) => {
  const db = req.app.locals.db;
  const { email, password, fullName } = req.body;
  const errors = auth.validateCredentials({ email, password, fullName });
  const rerender = (status, errs) => res.status(status).render('owner/reviewers', {
    reviewers: db.prepare("SELECT id, full_name, email, active, created_at, 0 AS open_count FROM users WHERE role = 'reviewer' ORDER BY full_name").all(),
    errors: errs, values: { email, fullName },
  });
  if (Object.keys(errors).length) return rerender(400, errors);
  try {
    auth.createUser(db, { email, password, fullName, role: 'reviewer' }, req.user.id);
  } catch (e) {
    if (e.status === 409) return rerender(409, { email: e.message });
    throw e;
  }
  res.redirect('/owner/reviewers?msg=Reviewer account created. Share the temporary password with them securely.');
});

router.post('/reviewers/:id/toggle', (req, res) => {
  const db = req.app.locals.db;
  const rv = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'reviewer'").get(Number(req.params.id));
  if (!rv) return res.status(404).render('error', { status: 404, message: 'Reviewer not found' });
  const next = rv.active ? 0 : 1;
  db.prepare('UPDATE users SET active = ? WHERE id = ?').run(next, rv.id);
  if (!next) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(rv.id);
  audit(db, req.user.id, next ? 'reviewer.activate' : 'reviewer.deactivate', 'user', rv.id, null);
  res.redirect(`/owner/reviewers?msg=${encodeURIComponent(`${rv.full_name} ${next ? 'activated' : 'deactivated'}.`)}`);
});

router.get('/audit', (req, res) => {
  const db = req.app.locals.db;
  res.render('owner/audit', {
    entries: db.prepare(`SELECT l.*, u.full_name AS actor, u.role AS actor_role FROM audit_log l
                         LEFT JOIN users u ON u.id = l.actor_id ORDER BY l.id DESC LIMIT 300`).all(),
  });
});

module.exports = router;
