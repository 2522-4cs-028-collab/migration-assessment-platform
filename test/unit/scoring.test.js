'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  pointsForValue, maxPoints, validateBands, percentage, rankPathways,
} = require('../../src/domain/scoring');

// Worked examples below are computed by hand from the band definitions, independently of the code.

const LANGUAGE = [{ min: 8, points: 20 }, { min: 7, points: 15 }, { min: 6, points: 10 }];
const AGE = [{ min: 18, max: 29, points: 20 }, { min: 30, max: 39, points: 10 }, { min: 40, max: 44, points: 5 }];

test('pointsForValue returns the first matching band', () => {
  assert.equal(pointsForValue(LANGUAGE, 8.5), 20);
  assert.equal(pointsForValue(LANGUAGE, 7), 15);
  assert.equal(pointsForValue(LANGUAGE, 6.5), 10);
});

test('pointsForValue returns 0 when no band matches or value is missing', () => {
  assert.equal(pointsForValue(LANGUAGE, 5.5), 0);
  assert.equal(pointsForValue(LANGUAGE, undefined), 0);
  assert.equal(pointsForValue(LANGUAGE, null), 0);
});

test('pointsForValue respects inclusive min and max bounds', () => {
  assert.equal(pointsForValue(AGE, 18), 20);
  assert.equal(pointsForValue(AGE, 29), 20);
  assert.equal(pointsForValue(AGE, 30), 10);
  assert.equal(pointsForValue(AGE, 44), 5);
  assert.equal(pointsForValue(AGE, 45), 0);
  assert.equal(pointsForValue(AGE, 17), 0);
});

test('maxPoints is the highest band', () => {
  assert.equal(maxPoints(LANGUAGE), 20);
  assert.equal(maxPoints([]), 0);
});

test('validateBands accepts good bands and rejects bad ones', () => {
  assert.deepEqual(validateBands(LANGUAGE), []);
  assert.ok(validateBands([]).length > 0, 'empty list');
  assert.ok(validateBands([{ min: 5 }]).length > 0, 'missing points');
  assert.ok(validateBands([{ min: 5, max: 1, points: 3 }]).length > 0, 'min > max');
  assert.ok(validateBands([{ points: -1 }]).length > 0, 'negative points');
  assert.ok(validateBands('nope').length > 0, 'not an array');
});

test('percentage: worked example with weights and full verification', () => {
  // language 15/20 weight 2, age 10/20 weight 1 -> (30 + 10) / (40 + 20) = 66.7%
  const items = [
    { points: 15, maxPoints: 20, weight: 2, verified: true },
    { points: 10, maxPoints: 20, weight: 1, verified: true },
  ];
  assert.equal(percentage(items), 66.7);
});

test('percentage: unverified criteria earn 0 when verification is required', () => {
  const items = [
    { points: 20, maxPoints: 20, weight: 1, verified: true },
    { points: 20, maxPoints: 20, weight: 1, verified: false },
  ];
  assert.equal(percentage(items, { requireVerified: true }), 50);
  assert.equal(percentage(items, { requireVerified: false }), 100);
});

test('percentage of an empty or zero-max set is 0', () => {
  assert.equal(percentage([]), 0);
  assert.equal(percentage([{ points: 0, maxPoints: 0, weight: 1, verified: true }]), 0);
});

test('rankPathways returns top 3 eligible, highest first, ties broken by country name', () => {
  const results = [
    { pathwayId: 1, country: 'Canada', pct: 80, threshold: 50 },
    { pathwayId: 2, country: 'Australia', pct: 80, threshold: 50 },
    { pathwayId: 3, country: 'Germany', pct: 70, threshold: 50 },
    { pathwayId: 4, country: 'Italy', pct: 60, threshold: 50 },
    { pathwayId: 5, country: 'United States', pct: 45, threshold: 50 },
  ];
  const r = rankPathways(results);
  assert.deepEqual(r.top.map((x) => x.country), ['Australia', 'Canada', 'Germany']);
  assert.deepEqual(r.eligible.map((x) => x.country), ['Australia', 'Canada', 'Germany', 'Italy']);
  assert.deepEqual(r.notEligible.map((x) => x.country), ['United States']);
});

test('rankPathways does not pad the list when fewer than 3 pass the threshold', () => {
  const results = [
    { pathwayId: 1, country: 'Canada', pct: 55, threshold: 50 },
    { pathwayId: 2, country: 'Italy', pct: 49.9, threshold: 50 },
  ];
  const r = rankPathways(results);
  assert.equal(r.top.length, 1);
  assert.equal(r.top[0].country, 'Canada');
});

test('rankPathways treats a score equal to the threshold as eligible', () => {
  const r = rankPathways([{ pathwayId: 1, country: 'UK', pct: 50, threshold: 50 }]);
  assert.equal(r.top.length, 1);
});
