'use strict';

/** Application statuses (decision D-012) with labels shown to users. */
const STATUS = {
  draft: 'Draft',
  payment_pending: 'Payment Pending',
  submitted: 'Submitted',
  under_review: 'Under Review',
  info_requested: 'Info Requested',
  assessed: 'Assessed',
  report_released: 'Report Released',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

/** Allowed transitions: from -> { to: [roles allowed] }. "system" = payment confirmation. */
const TRANSITIONS = {
  draft: { payment_pending: ['customer'], cancelled: ['customer'] },
  payment_pending: { draft: ['customer'], submitted: ['system'], cancelled: ['customer'] },
  submitted: { under_review: ['owner'] },
  under_review: { info_requested: ['reviewer'], assessed: ['reviewer'], rejected: ['reviewer'] },
  info_requested: { under_review: ['customer'], rejected: ['reviewer'] },
  assessed: { report_released: ['reviewer'], under_review: ['reviewer'], rejected: ['reviewer'] },
  report_released: {},
  cancelled: {},
  rejected: {},
};

const IN_PROCESS = new Set(['submitted', 'under_review', 'info_requested', 'assessed']);
const CUSTOMER_EDITABLE = new Set(['draft', 'info_requested']);

function canTransition(from, to, role) {
  return Boolean(TRANSITIONS[from]?.[to]?.includes(role));
}

function assertTransition(from, to, role) {
  if (!canTransition(from, to, role)) {
    const err = new Error(`Status change from "${STATUS[from] ?? from}" to "${STATUS[to] ?? to}" is not allowed for ${role}`);
    err.status = 409;
    throw err;
  }
}

module.exports = { STATUS, TRANSITIONS, IN_PROCESS, CUSTOMER_EDITABLE, canTransition, assertTransition };
