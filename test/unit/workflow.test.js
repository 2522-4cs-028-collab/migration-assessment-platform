'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { canTransition, assertTransition, STATUS, IN_PROCESS } = require('../../src/domain/workflow');

test('happy path transitions are allowed for the right role', () => {
  const path = [
    ['draft', 'payment_pending', 'customer'],
    ['payment_pending', 'submitted', 'system'],
    ['submitted', 'under_review', 'owner'],
    ['under_review', 'assessed', 'reviewer'],
    ['assessed', 'report_released', 'reviewer'],
  ];
  for (const [from, to, role] of path) assert.ok(canTransition(from, to, role), `${from} -> ${to} by ${role}`);
});

test('info request loop is allowed', () => {
  assert.ok(canTransition('under_review', 'info_requested', 'reviewer'));
  assert.ok(canTransition('info_requested', 'under_review', 'customer'));
});

test('customer cannot skip payment or release reports', () => {
  assert.equal(canTransition('draft', 'submitted', 'customer'), false);
  assert.equal(canTransition('payment_pending', 'submitted', 'customer'), false);
  assert.equal(canTransition('assessed', 'report_released', 'customer'), false);
});

test('only the reviewer can release; the owner cannot', () => {
  assert.equal(canTransition('assessed', 'report_released', 'owner'), false);
});

test('a report cannot be released before assessment', () => {
  assert.equal(canTransition('under_review', 'report_released', 'reviewer'), false);
});

test('cancellation only before payment', () => {
  assert.ok(canTransition('draft', 'cancelled', 'customer'));
  assert.ok(canTransition('payment_pending', 'cancelled', 'customer'));
  assert.equal(canTransition('submitted', 'cancelled', 'customer'), false);
});

test('released, cancelled and rejected are final', () => {
  for (const s of ['report_released', 'cancelled', 'rejected']) {
    for (const to of Object.keys(STATUS)) {
      for (const role of ['customer', 'owner', 'reviewer', 'system']) {
        assert.equal(canTransition(s, to, role), false, `${s} -> ${to} by ${role}`);
      }
    }
  }
});

test('assertTransition throws a clear error for an invalid move', () => {
  assert.throws(() => assertTransition('draft', 'report_released', 'customer'), /not allowed/);
});

test('in-process statuses match the dashboard definition', () => {
  assert.deepEqual([...IN_PROCESS].sort(), ['assessed', 'info_requested', 'submitted', 'under_review']);
});
