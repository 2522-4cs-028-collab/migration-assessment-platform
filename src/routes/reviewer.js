'use strict';
const express = require('express');
const { requireRole } = require('../app');
const apps = require('../services/applications');
const assessment = require('../services/assessment');
const { FIELDS, CATEGORY_FIELDS, displayValue } = require('../domain/fields');

const router = express.Router();
router.use(requireRole('reviewer'));

router.get('/', (req, res) => {
  const list = apps.listForReviewer(req.app.locals.db, req.user.id);
  const counts = list.reduce((m, a) => { m[a.status] = (m[a.status] || 0) + 1; return m; }, {});
  const TABS = ['review', 'waiting', 'release', 'done'];
  const tab = TABS.includes(req.query.tab) ? req.query.tab : 'review';
  res.render('reviewer/dashboard', { applications: list, counts, tab });
});

function renderReview(req, res, app, extra = {}) {
  const db = req.app.locals.db;
  if (app.status === 'under_review') assessment.ensureScores(db, app);
  const profile = db.prepare('SELECT * FROM customer_profiles WHERE user_id = ?').get(app.customer_id) || {};
  const { results, ranking } = assessment.buildResults(db, app);
  res.status(extra.status || 200).render('reviewer/application', {
    app,
    profile,
    answers: CATEGORY_FIELDS[app.category_code].map((f) => ({ label: FIELDS[f].label, value: displayValue(f, app.answers[f]) })),
    documents: apps.documentsFor(db, app.id),
    docTypes: apps.DOC_TYPES,
    results,
    ranking,
    draft: assessment.latestReport(db, app.id, 'draft'),
    errors: extra.errors || {},
    error: extra.error || null,
    submitted: extra.submitted || null,
  });
}

router.get('/applications/:id', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  renderReview(req, res, app);
});

router.post('/applications/:id/scores', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  // Form keys are "k<criterionId>" so the body parser never turns them into arrays.
  const criteria = Object.fromEntries(Object.entries(req.body.c || {}).map(([k, v]) => [k.replace(/^k/, ''), v]));
  const { errors } = assessment.saveReview(db, req.user, app, { criteria });
  if (Object.keys(errors).length) return renderReview(req, res, app, { errors, status: 400 });
  res.redirect(`/reviewer/applications/${app.id}?msg=Scores saved.#scoring`);
});

router.post('/applications/:id/request-info', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { error } = apps.requestInfo(db, req.user, app, req.body.note);
  if (error) return renderReview(req, res, app, { error, status: 400 });
  res.redirect(`/reviewer/applications/${app.id}?msg=Information requested from the customer.`);
});

router.post('/applications/:id/reject', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { error } = apps.reject(db, req.user, app, req.body.reason);
  if (error) return renderReview(req, res, app, { error, status: 400 });
  res.redirect(`/reviewer?msg=Application ${app.id} rejected.`);
});

router.post('/applications/:id/complete', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { error } = assessment.completeAssessment(db, req.user, app, req.body.comments);
  if (error) return renderReview(req, res, app, { error, status: 400 });
  res.redirect(`/reviewer/applications/${app.id}/report?msg=Assessment complete. Review the draft report before release.`);
});

router.post('/applications/:id/reopen', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  assessment.reopen(db, req.user, app);
  res.redirect(`/reviewer/applications/${app.id}?msg=Assessment reopened.`);
});

router.get('/applications/:id/report', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const report = app.status === 'report_released'
    ? assessment.latestReport(db, app.id, 'released')
    : assessment.latestReport(db, app.id, 'draft');
  if (!report) return res.redirect(`/reviewer/applications/${app.id}`);
  res.render('report', { app, report, preview: app.status === 'assessed', error: null });
});

router.post('/applications/:id/release', (req, res) => {
  const db = req.app.locals.db;
  const app = apps.getApplicationFor(db, req.user, req.params.id);
  const { error } = assessment.release(db, req.user, app, { confirm: req.body.confirm, version: req.body.version });
  if (error) {
    const report = assessment.latestReport(db, app.id, 'draft');
    return res.status(400).render('report', { app, report, preview: true, error });
  }
  res.redirect(`/reviewer?msg=Report for application ${app.id} approved and released to the customer.`);
});

module.exports = router;
