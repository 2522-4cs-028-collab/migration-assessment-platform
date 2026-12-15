'use strict';
const { audit, transaction } = require('../db');
const { pointsForValue, maxPoints, percentage, rankPathways } = require('../domain/scoring');
const { displayValue } = require('../domain/fields');
const { listPathways, getCriteria } = require('./catalog');
const { assertTransition } = require('../domain/workflow');

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

const DISCLAIMER = 'This is a preliminary assessment based on configured sample criteria and the information you provided. '
  + 'It is not legal advice, not an official eligibility decision, and does not guarantee any visa or immigration outcome. '
  + 'Always check the official government source before applying.';

/**
 * Create or refresh the system-suggested score for every criterion of every active pathway in the
 * application's category. Rows without a reviewer override follow the suggestion.
 */
function ensureScores(db, app) {
  const pathways = listPathways(db, { categoryId: app.category_id, activeOnly: true });
  const sel = db.prepare('SELECT * FROM criterion_scores WHERE application_id = ? AND criterion_id = ?');
  const ins = db.prepare('INSERT INTO criterion_scores (application_id, criterion_id, suggested_points, final_points) VALUES (?,?,?,?)');
  const upd = db.prepare(`UPDATE criterion_scores SET suggested_points = ?,
                          final_points = CASE WHEN override_reason IS NULL THEN ? ELSE final_points END WHERE id = ?`);
  transaction(db, () => {
    for (const p of pathways) {
      for (const c of getCriteria(db, p.id)) {
        const suggested = pointsForValue(c.bands, app.answers[c.field]);
        const row = sel.get(app.id, c.id);
        if (!row) ins.run(app.id, c.id, suggested, suggested);
        else if (row.suggested_points !== suggested) upd.run(suggested, suggested, row.id);
      }
    }
  });
}

/** Full per-country breakdown and ranking. requireVerified: unverified criteria earn 0 (final scoring). */
function buildResults(db, app, { requireVerified = true } = {}) {
  const pathways = listPathways(db, { categoryId: app.category_id, activeOnly: true });
  const scores = db.prepare('SELECT * FROM criterion_scores WHERE application_id = ?').all(app.id);
  const byCrit = new Map(scores.map((s) => [s.criterion_id, s]));
  const results = pathways.map((p) => {
    const criteria = getCriteria(db, p.id).map((c) => {
      const s = byCrit.get(c.id);
      return {
        id: c.id, field: c.field, label: c.label, weight: c.weight,
        value: displayValue(c.field, app.answers[c.field]),
        maxPoints: maxPoints(c.bands),
        suggested: s ? s.suggested_points : pointsForValue(c.bands, app.answers[c.field]),
        points: s ? s.final_points : 0,
        verified: Boolean(s?.verified),
        overrideReason: s?.override_reason || null,
      };
    });
    return {
      pathwayId: p.id, country: p.country_name, pathwayName: p.name, threshold: p.threshold_pct,
      verificationStatus: p.verification_status, sourceUrl: p.source_url, version: p.version,
      pct: percentage(criteria, { requireVerified }),
      suggestedPct: percentage(criteria.map((c) => ({ ...c, points: c.suggested })), { requireVerified: false }),
      criteria,
    };
  });
  return { results, ranking: rankPathways(results) };
}

/**
 * Reviewer saves verification and scores. input.criteria: { [criterionId]: { final, verified, reason } }.
 * Changing a score away from the suggestion requires a written reason (audit-logged).
 */
function saveReview(db, user, app, input) {
  if (user.role !== 'reviewer' || app.reviewer_id !== user.id) throw httpError(404, 'Application not found');
  if (app.status !== 'under_review') throw httpError(409, 'Scores can only be changed while the application is under review');
  ensureScores(db, app);
  const { results } = buildResults(db, app);
  const errors = {};
  const changes = [];
  for (const r of results) {
    for (const c of r.criteria) {
      const ci = input.criteria?.[c.id];
      if (!ci) continue;
      const final = Number(ci.final);
      const verified = ci.verified === '1' || ci.verified === true || ci.verified === 'on';
      const reason = String(ci.reason || '').trim();
      if (!Number.isFinite(final) || final < 0 || final > c.maxPoints) { errors[c.id] = `${r.country} – ${c.label}: score must be between 0 and ${c.maxPoints}`; continue; }
      const overridden = final !== c.suggested;
      if (overridden && reason.length < 5) { errors[c.id] = `${r.country} – ${c.label}: a reason (at least 5 characters) is required to change the suggested score`; continue; }
      changes.push({ id: c.id, final, verified, reason: overridden ? reason.slice(0, 1000) : null, prev: c, country: r.country });
    }
  }
  if (Object.keys(errors).length) return { errors };
  const upd = db.prepare(`UPDATE criterion_scores SET final_points = ?, verified = ?, override_reason = ?, reviewer_id = ?,
                          updated_at = datetime('now') WHERE application_id = ? AND criterion_id = ?`);
  transaction(db, () => {
    for (const ch of changes) {
      upd.run(ch.final, ch.verified ? 1 : 0, ch.reason, user.id, app.id, ch.id);
      if (ch.final !== ch.prev.points || ch.verified !== ch.prev.verified || ch.reason !== ch.prev.overrideReason) {
        audit(db, user.id, ch.reason ? 'score.override' : 'score.review', 'application', app.id, {
          criterion_id: ch.id, country: ch.country, suggested: ch.prev.suggested,
          before: { points: ch.prev.points, verified: ch.prev.verified }, after: { points: ch.final, verified: ch.verified }, reason: ch.reason,
        });
      }
    }
  });
  return { errors: {} };
}

function latestReport(db, appId, status) {
  const row = status
    ? db.prepare('SELECT * FROM reports WHERE application_id = ? AND status = ? ORDER BY version DESC LIMIT 1').get(appId, status)
    : db.prepare('SELECT * FROM reports WHERE application_id = ? ORDER BY version DESC LIMIT 1').get(appId);
  return row ? { ...row, content: JSON.parse(row.content) } : null;
}

/** Reviewer finishes scoring: freezes a draft report version and moves to Assessed. */
function completeAssessment(db, user, app, comments) {
  if (user.role !== 'reviewer' || app.reviewer_id !== user.id) throw httpError(404, 'Application not found');
  assertTransition(app.status, 'assessed', 'reviewer');
  const text = String(comments || '').trim();
  if (text.length < 10) return { error: 'Add reviewer comments for the customer (at least 10 characters)' };
  ensureScores(db, app);
  const { results, ranking } = buildResults(db, app);
  const content = {
    generatedAt: new Date().toISOString(),
    category: app.category_name,
    customer: app.customer_name,
    reviewer: user.fullName,
    reviewerComments: text.slice(0, 5000),
    top: ranking.top.map((r) => ({ country: r.country, pct: r.pct, threshold: r.threshold })),
    notEligible: ranking.notEligible.map((r) => ({ country: r.country, pct: r.pct, threshold: r.threshold })),
    pathways: results.map((r) => ({
      country: r.country, pathwayName: r.pathwayName, pct: r.pct, threshold: r.threshold, version: r.version,
      verificationStatus: r.verificationStatus, sourceUrl: r.sourceUrl,
      criteria: r.criteria.map((c) => ({ label: c.label, value: c.value, points: c.verified ? c.points : 0, maxPoints: c.maxPoints, weight: c.weight, verified: c.verified, overrideReason: c.overrideReason })),
    })),
    disclaimer: DISCLAIMER,
  };
  transaction(db, () => {
    const version = (db.prepare('SELECT COALESCE(MAX(version),0) AS v FROM reports WHERE application_id = ?').get(app.id).v) + 1;
    db.prepare("UPDATE reports SET status = 'superseded' WHERE application_id = ? AND status = 'draft'").run(app.id);
    db.prepare("INSERT INTO reports (application_id, version, content, status, created_by) VALUES (?,?,?,'draft',?)")
      .run(app.id, version, JSON.stringify(content), user.id);
    db.prepare("UPDATE applications SET status = 'assessed', updated_at = datetime('now') WHERE id = ? AND status = 'under_review'").run(app.id);
    audit(db, user.id, 'application.status', 'application', app.id, { from: app.status, to: 'assessed', report_version: version });
  });
  return { error: null };
}

/** Reviewer reopens an assessed application for changes; the draft report is superseded. */
function reopen(db, user, app) {
  if (user.role !== 'reviewer' || app.reviewer_id !== user.id) throw httpError(404, 'Application not found');
  assertTransition(app.status, 'under_review', 'reviewer');
  transaction(db, () => {
    db.prepare("UPDATE reports SET status = 'superseded' WHERE application_id = ? AND status = 'draft'").run(app.id);
    db.prepare("UPDATE applications SET status = 'under_review', updated_at = datetime('now') WHERE id = ? AND status = 'assessed'").run(app.id);
    audit(db, user.id, 'application.status', 'application', app.id, { from: 'assessed', to: 'under_review' });
  });
}

/** Human approval gate (D-009): only the assigned reviewer, only with explicit confirmation, only the current draft. */
function release(db, user, app, { confirm, version }) {
  if (user.role !== 'reviewer' || app.reviewer_id !== user.id) throw httpError(404, 'Application not found');
  assertTransition(app.status, 'report_released', 'reviewer');
  if (confirm !== 'yes') return { error: 'Tick the confirmation box to approve and release the report' };
  const draft = latestReport(db, app.id, 'draft');
  if (!draft) return { error: 'There is no draft report to release' };
  if (Number(version) !== draft.version) return { error: 'The report changed since you opened it; review the current version' };
  transaction(db, () => {
    db.prepare("UPDATE reports SET status = 'released', released_by = ?, released_at = datetime('now') WHERE id = ? AND status = 'draft'").run(user.id, draft.id);
    db.prepare("UPDATE applications SET status = 'report_released', updated_at = datetime('now') WHERE id = ? AND status = 'assessed'").run(app.id);
    audit(db, user.id, 'report.release', 'application', app.id, { report_version: draft.version });
  });
  return { error: null };
}

/** Customers only ever see a released report. */
function releasedReportFor(db, user, app) {
  if (user.role === 'customer' && app.customer_id !== user.id) throw httpError(404, 'Report not found');
  if (app.status !== 'report_released') throw httpError(404, 'Report not found');
  return latestReport(db, app.id, 'released');
}

module.exports = { DISCLAIMER, ensureScores, buildResults, saveReview, completeAssessment, reopen, release, latestReport, releasedReportFor };
