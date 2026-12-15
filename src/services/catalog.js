'use strict';
const { audit, transaction } = require('../db');
const { validateBands } = require('../domain/scoring');
const { FIELDS } = require('../domain/fields');

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

function listCategories(db) {
  return db.prepare('SELECT * FROM categories ORDER BY id').all();
}

function getCategory(db, id) {
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
}

function listPathways(db, { categoryId, activeOnly = false } = {}) {
  let sql = `SELECT p.*, c.name AS country_name, c.code AS country_code, k.name AS category_name, k.code AS category_code
             FROM pathways p JOIN countries c ON c.id = p.country_id JOIN categories k ON k.id = p.category_id WHERE 1=1`;
  const args = [];
  if (categoryId) { sql += ' AND p.category_id = ?'; args.push(categoryId); }
  if (activeOnly) sql += ' AND p.active = 1 AND c.active = 1';
  sql += ' ORDER BY k.id, c.name';
  return db.prepare(sql).all(...args);
}

function getCriteria(db, pathwayId) {
  return db.prepare('SELECT * FROM criteria WHERE pathway_id = ? ORDER BY sort_order, id').all(pathwayId)
    .map((c) => ({ ...c, bands: JSON.parse(c.bands) }));
}

function getPathway(db, id) {
  const p = listPathways(db).find((x) => x.id === Number(id));
  if (!p) return null;
  return { ...p, criteria: getCriteria(db, p.id) };
}

/**
 * Update a pathway's settings and criteria (Business Owner score configuration).
 * input: { threshold_pct, active, verification_status, source_url, source_note, retrieved_at, criteria: [{id, weight, bands(JSON string)}] }
 * Returns { errors } (empty on success). Bumps the pathway version and writes an audit entry.
 */
function updatePathway(db, actorId, id, input) {
  const p = getPathway(db, id);
  if (!p) throw httpError(404, 'Pathway not found');
  const errors = {};
  const threshold = Number(input.threshold_pct);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) errors.threshold_pct = 'Threshold must be between 0 and 100';
  const status = input.verification_status;
  if (!['unverified', 'verified'].includes(status)) errors.verification_status = 'Choose verified or unverified';
  const url = String(input.source_url || '').trim();
  if (url && !/^https:\/\/[^\s]+$/i.test(url)) errors.source_url = 'Source must be an https:// link';
  if (status === 'verified' && (!url || !String(input.retrieved_at || '').trim())) {
    errors.verification_status = 'A verified rule needs a source link and a retrieved date';
  }
  const retrieved = String(input.retrieved_at || '').trim();
  if (retrieved && !/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) errors.retrieved_at = 'Use the date format YYYY-MM-DD';

  const updates = [];
  for (const c of p.criteria) {
    const ci = (input.criteria || []).find((x) => Number(x.id) === c.id);
    if (!ci) continue;
    const weight = Number(ci.weight);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 10) { errors[`weight_${c.id}`] = `${c.label}: weight must be greater than 0 and at most 10`; continue; }
    let bands;
    try { bands = JSON.parse(ci.bands); } catch { errors[`bands_${c.id}`] = `${c.label}: bands are not valid JSON`; continue; }
    const bandErrors = validateBands(bands);
    if (bandErrors.length) { errors[`bands_${c.id}`] = `${c.label}: ${bandErrors.join('; ')}`; continue; }
    updates.push({ id: c.id, weight, bands: JSON.stringify(bands.map(({ min, max, points }) => ({ ...(min !== undefined && min !== null ? { min } : {}), ...(max !== undefined && max !== null ? { max } : {}), points }))) });
  }
  if (Object.keys(errors).length) return { errors };

  transaction(db, () => {
    db.prepare(`UPDATE pathways SET threshold_pct = ?, active = ?, verification_status = ?, source_url = ?, source_note = ?,
                retrieved_at = ?, version = version + 1, updated_at = datetime('now') WHERE id = ?`)
      .run(threshold, input.active ? 1 : 0, status, url || null, String(input.source_note || '').slice(0, 1000) || null, retrieved || null, p.id);
    const upd = db.prepare('UPDATE criteria SET weight = ?, bands = ? WHERE id = ? AND pathway_id = ?');
    for (const u of updates) upd.run(u.weight, u.bands, u.id, p.id);
    audit(db, actorId, 'config.pathway_update', 'pathway', p.id, {
      before: { threshold_pct: p.threshold_pct, verification_status: p.verification_status, criteria: p.criteria.map((c) => ({ id: c.id, weight: c.weight, bands: c.bands })) },
      after: { threshold_pct: threshold, verification_status: status, criteria: updates.map((u) => ({ id: u.id, weight: u.weight, bands: JSON.parse(u.bands) })) },
    });
  });
  return { errors: {} };
}

function getFee(db) {
  return Number(db.prepare("SELECT value FROM settings WHERE key = 'fee_pkr'").get()?.value ?? 0);
}

function setFee(db, actorId, value) {
  const fee = Number(value);
  if (!Number.isInteger(fee) || fee < 100 || fee > 1000000) return { error: 'Fee must be a whole number between 100 and 1,000,000 PKR' };
  const old = getFee(db);
  db.prepare("INSERT INTO settings (key, value) VALUES ('fee_pkr', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(fee));
  audit(db, actorId, 'config.fee_update', 'setting', null, { before: old, after: fee });
  return { error: null };
}

module.exports = { listCategories, getCategory, listPathways, getCriteria, getPathway, updatePathway, getFee, setFee, FIELDS };
