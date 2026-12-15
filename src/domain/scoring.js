'use strict';

/**
 * Scoring rules are "bands": an ordered list of { min?, max?, points }.
 * The first band whose inclusive range contains the value gives the points; no match gives 0.
 */
function pointsForValue(bands, value) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) return 0;
  const v = Number(value);
  for (const b of bands) {
    const okMin = b.min === undefined || b.min === null || v >= b.min;
    const okMax = b.max === undefined || b.max === null || v <= b.max;
    if (okMin && okMax) return b.points;
  }
  return 0;
}

function maxPoints(bands) {
  return bands.reduce((m, b) => Math.max(m, b.points), 0);
}

/** Returns a list of human-readable problems; empty means valid. */
function validateBands(bands) {
  if (!Array.isArray(bands)) return ['Bands must be a list'];
  if (bands.length === 0) return ['At least one band is required'];
  const errors = [];
  bands.forEach((b, i) => {
    const n = i + 1;
    if (typeof b !== 'object' || b === null) { errors.push(`Band ${n} is not an object`); return; }
    if (!Number.isFinite(b.points)) errors.push(`Band ${n} needs numeric points`);
    else if (b.points < 0 || b.points > 1000) errors.push(`Band ${n} points must be between 0 and 1000`);
    for (const k of ['min', 'max']) {
      if (b[k] !== undefined && b[k] !== null && !Number.isFinite(b[k])) errors.push(`Band ${n} ${k} must be a number`);
    }
    if (Number.isFinite(b.min) && Number.isFinite(b.max) && b.min > b.max) errors.push(`Band ${n} min is greater than max`);
  });
  return errors;
}

/**
 * Weighted percentage of achieved points over maximum points, rounded to 1 decimal.
 * With requireVerified, an unverified criterion contributes 0 points (but still counts in the maximum).
 */
function percentage(items, { requireVerified = true } = {}) {
  let got = 0;
  let max = 0;
  for (const it of items) {
    const w = it.weight ?? 1;
    max += it.maxPoints * w;
    if (!requireVerified || it.verified) got += it.points * w;
  }
  if (max <= 0) return 0;
  return Math.round((got / max) * 1000) / 10;
}

/**
 * Rank pathway results. A pathway is eligible when pct >= threshold.
 * Order: higher pct first, ties by country name. Top list holds at most 3 and is never padded.
 */
function rankPathways(results) {
  const sorted = [...results].sort((a, b) => b.pct - a.pct || a.country.localeCompare(b.country));
  const eligible = sorted.filter((r) => r.pct >= r.threshold);
  const notEligible = sorted.filter((r) => r.pct < r.threshold);
  return { top: eligible.slice(0, 3), eligible, notEligible };
}

module.exports = { pointsForValue, maxPoints, validateBands, percentage, rankPathways };
