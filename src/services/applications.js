'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { audit, transaction } = require('../db');
const { assertTransition, CUSTOMER_EDITABLE, IN_PROCESS } = require('../domain/workflow');
const { validateAnswers } = require('../domain/fields');
const { getCategory, getFee } = require('./catalog');

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

const DOC_TYPES = {
  passport: 'Passport',
  cnic: 'CNIC',
  degree: 'Degree / transcript (HEC / IBCC attested)',
  language_test: 'English test result',
  experience_letter: 'Experience letter',
  bank_statement: 'Bank statement / proof of funds',
  job_offer: 'Job offer letter',
  admission_letter: 'Admission / offer letter',
  family_proof: 'Family relationship proof',
  business_proof: 'Business / investment proof',
  other: 'Other',
};
const ALLOWED_MIME = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_DOCS_PER_APP = 20;

const BASE_SELECT = `SELECT a.*, k.code AS category_code, k.name AS category_name,
  cu.full_name AS customer_name, cu.email AS customer_email, rv.full_name AS reviewer_name
  FROM applications a JOIN categories k ON k.id = a.category_id
  JOIN users cu ON cu.id = a.customer_id LEFT JOIN users rv ON rv.id = a.reviewer_id`;

function hydrate(row) { return row ? { ...row, answers: JSON.parse(row.answers) } : null; }

function getApplication(db, id) {
  return hydrate(db.prepare(`${BASE_SELECT} WHERE a.id = ?`).get(id));
}

/**
 * Load an application only if this user may see it; otherwise 404 (never reveal existence).
 * Customer: own applications. Reviewer: assigned applications. Owner: all applications (no document download).
 */
function getApplicationFor(db, user, id) {
  const app = getApplication(db, Number(id));
  const allowed = app && (
    (user.role === 'customer' && app.customer_id === user.id)
    || (user.role === 'reviewer' && app.reviewer_id === user.id)
    || user.role === 'owner');
  if (!allowed) throw httpError(404, 'Application not found');
  return app;
}

function listForCustomer(db, customerId) {
  return db.prepare(`${BASE_SELECT} WHERE a.customer_id = ? ORDER BY a.id DESC`).all(customerId).map(hydrate);
}

function listForReviewer(db, reviewerId) {
  return db.prepare(`${BASE_SELECT} WHERE a.reviewer_id = ? ORDER BY a.updated_at DESC`).all(reviewerId).map(hydrate);
}

function listAll(db, { status } = {}) {
  const rows = status
    ? db.prepare(`${BASE_SELECT} WHERE a.status = ? ORDER BY a.id DESC`).all(status)
    : db.prepare(`${BASE_SELECT} ORDER BY a.id DESC`).all();
  return rows.map(hydrate);
}

function setStatus(db, app, to, role, actorId, extra = {}) {
  assertTransition(app.status, to, role);
  const sets = ["status = ?", "updated_at = datetime('now')"];
  const args = [to];
  for (const [k, v] of Object.entries(extra)) { sets.push(`${k} = ?`); args.push(v); }
  args.push(app.id, app.status);
  const res = db.prepare(`UPDATE applications SET ${sets.join(', ')} WHERE id = ? AND status = ?`).run(...args);
  if (res.changes !== 1) throw httpError(409, 'The application changed in the meantime; reload and try again');
  audit(db, actorId, 'application.status', 'application', app.id, { from: app.status, to, ...extra });
}

function createApplication(db, customerId, categoryId) {
  const cat = getCategory(db, Number(categoryId));
  if (!cat) throw httpError(400, 'Choose a migration category');
  const id = Number(db.prepare('INSERT INTO applications (customer_id, category_id) VALUES (?, ?)').run(customerId, cat.id).lastInsertRowid);
  audit(db, customerId, 'application.create', 'application', id, { category: cat.code });
  return id;
}

/** Save answers. Allowed in Draft, and in Info Requested (customer fixes what the reviewer asked for). */
function saveAnswers(db, user, app, input) {
  if (app.customer_id !== user.id) throw httpError(404, 'Application not found');
  if (!CUSTOMER_EDITABLE.has(app.status)) throw httpError(409, 'This application can no longer be edited');
  const { values, errors } = validateAnswers(app.category_code, input);
  if (Object.keys(errors).length) return { errors };
  db.prepare("UPDATE applications SET answers = ?, updated_at = datetime('now') WHERE id = ?").run(JSON.stringify(values), app.id);
  audit(db, user.id, 'application.answers', 'application', app.id, { before: app.answers, after: values });
  return { errors: {} };
}

function documentsFor(db, appId) {
  return db.prepare(`SELECT d.*, u.full_name AS uploader FROM documents d JOIN users u ON u.id = d.uploaded_by
                     WHERE d.application_id = ? ORDER BY d.id`).all(appId);
}

/** Move to payment. Requires complete answers and at least one document. */
function proceedToPayment(db, user, app) {
  if (app.customer_id !== user.id) throw httpError(404, 'Application not found');
  const { errors } = validateAnswers(app.category_code, app.answers, { requireAll: true });
  if (Object.keys(errors).length) return { errors };
  if (documentsFor(db, app.id).length === 0) return { errors: { documents: 'Upload at least one supporting document before payment' } };
  setStatus(db, app, 'payment_pending', 'customer', user.id, { fee_pkr: getFee(db) });
  return { errors: {} };
}

function backToDraft(db, user, app) {
  if (app.customer_id !== user.id) throw httpError(404, 'Application not found');
  setStatus(db, app, 'draft', 'customer', user.id);
}

function cancel(db, user, app) {
  if (app.customer_id !== user.id) throw httpError(404, 'Application not found');
  setStatus(db, app, 'cancelled', 'customer', user.id);
}

/**
 * MOCK payment (decision D-007). No real money moves. `outcome` simulates the provider's answer.
 * A successful payment for the exact fee moves the application to Submitted.
 */
function pay(db, user, app, { method, outcome }) {
  if (app.customer_id !== user.id) throw httpError(404, 'Application not found');
  if (app.status !== 'payment_pending') throw httpError(409, 'This application is not waiting for payment');
  if (!['jazzcash', 'easypaisa', 'card'].includes(method)) return { ok: false, error: 'Choose a payment method' };
  const success = outcome === 'success';
  const reference = `MOCK-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  transaction(db, () => {
    db.prepare('INSERT INTO payments (application_id, amount_pkr, method, status, reference) VALUES (?,?,?,?,?)')
      .run(app.id, app.fee_pkr, method, success ? 'success' : 'failed', reference);
    audit(db, user.id, success ? 'payment.success' : 'payment.failed', 'application', app.id, { amount_pkr: app.fee_pkr, method, reference });
    if (success) setStatus(db, app, 'submitted', 'system', user.id, { submitted_at: new Date().toISOString() });
  });
  return success ? { ok: true, reference } : { ok: false, error: `Payment failed (reference ${reference}). You can try again.` };
}

function paymentsFor(db, appId) {
  return db.prepare('SELECT * FROM payments WHERE application_id = ? ORDER BY id').all(appId);
}

function canUpload(user, app) {
  return user.role === 'customer' && app.customer_id === user.id && CUSTOMER_EDITABLE.has(app.status);
}

function addDocument(db, uploadDir, user, app, file, docType) {
  if (!canUpload(user, app)) throw httpError(409, 'Documents can only be added while the application is a draft or when information is requested');
  if (!DOC_TYPES[docType]) return { error: 'Choose a document type' };
  if (!file) return { error: 'Choose a file to upload' };
  const ext = ALLOWED_MIME[file.mimetype];
  if (!ext) return { error: 'Only PDF, JPG and PNG files are allowed' };
  if (!looksLike(file.buffer, file.mimetype)) return { error: 'The file content does not match its type' };
  if (file.size > MAX_UPLOAD_BYTES) return { error: 'File is larger than 5 MB' };
  if (documentsFor(db, app.id).length >= MAX_DOCS_PER_APP) return { error: `At most ${MAX_DOCS_PER_APP} documents per application` };
  const stored = `${crypto.randomBytes(16).toString('hex')}${ext}`;
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, stored), file.buffer, { flag: 'wx' });
  const original = path.basename(String(file.originalname)).replace(/[^\w.\- ()]/g, '_').slice(0, 150) || 'document';
  const id = Number(db.prepare(`INSERT INTO documents (application_id, doc_type, original_name, stored_name, mime_type, size_bytes, uploaded_by)
                                VALUES (?,?,?,?,?,?,?)`).run(app.id, docType, original, stored, file.mimetype, file.size, user.id).lastInsertRowid);
  audit(db, user.id, 'document.upload', 'application', app.id, { document_id: id, doc_type: docType, size: file.size });
  return { error: null, id };
}

/** Magic-number check so a renamed executable is not accepted as a PDF/image. */
function looksLike(buf, mime) {
  if (!buf || buf.length < 4) return false;
  if (mime === 'application/pdf') return buf.subarray(0, 4).toString('latin1') === '%PDF';
  if (mime === 'image/png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (mime === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return false;
}

function deleteDocument(db, uploadDir, user, app, docId) {
  if (!canUpload(user, app)) throw httpError(409, 'Documents can no longer be removed');
  const doc = db.prepare('SELECT * FROM documents WHERE id = ? AND application_id = ?').get(Number(docId), app.id);
  if (!doc) throw httpError(404, 'Document not found');
  db.prepare('DELETE FROM documents WHERE id = ?').run(doc.id);
  fs.rmSync(path.join(uploadDir, doc.stored_name), { force: true });
  audit(db, user.id, 'document.delete', 'application', app.id, { document_id: doc.id });
}

/** Documents are private: only the owning customer and the assigned reviewer can download. */
function getDocumentFor(db, user, docId) {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(Number(docId));
  if (!doc) throw httpError(404, 'Document not found');
  const app = getApplication(db, doc.application_id);
  const allowed = (user.role === 'customer' && app.customer_id === user.id) || (user.role === 'reviewer' && app.reviewer_id === user.id);
  if (!allowed) throw httpError(404, 'Document not found');
  audit(db, user.id, 'document.view', 'application', app.id, { document_id: doc.id });
  return doc;
}

/** Business Owner assigns (or reassigns) a reviewer. First assignment moves Submitted -> Under Review. */
function assignReviewer(db, owner, app, reviewerId) {
  const rv = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'reviewer' AND active = 1").get(Number(reviewerId));
  if (!rv) return { error: 'Choose an active reviewer' };
  if (app.status === 'submitted') {
    setStatus(db, app, 'under_review', 'owner', owner.id, { reviewer_id: rv.id });
  } else if (IN_PROCESS.has(app.status)) {
    db.prepare("UPDATE applications SET reviewer_id = ?, updated_at = datetime('now') WHERE id = ?").run(rv.id, app.id);
    audit(db, owner.id, 'application.reassign', 'application', app.id, { from: app.reviewer_id, to: rv.id });
  } else {
    return { error: 'A reviewer can only be assigned to paid applications that are still in process' };
  }
  return { error: null };
}

function requireAssignedReviewer(user, app) {
  if (user.role !== 'reviewer' || app.reviewer_id !== user.id) throw httpError(404, 'Application not found');
}

function requestInfo(db, user, app, note) {
  requireAssignedReviewer(user, app);
  const text = String(note || '').trim();
  if (text.length < 5) return { error: 'Explain what information is needed (at least 5 characters)' };
  setStatus(db, app, 'info_requested', 'reviewer', user.id, { info_request_note: text.slice(0, 2000) });
  return { error: null };
}

function resubmit(db, user, app) {
  if (app.customer_id !== user.id) throw httpError(404, 'Application not found');
  const { errors } = validateAnswers(app.category_code, app.answers, { requireAll: true });
  if (Object.keys(errors).length) return { errors };
  setStatus(db, app, 'under_review', 'customer', user.id);
  return { errors: {} };
}

function reject(db, user, app, reason) {
  requireAssignedReviewer(user, app);
  const text = String(reason || '').trim();
  if (text.length < 5) return { error: 'A rejection reason is required (at least 5 characters)' };
  setStatus(db, app, 'rejected', 'reviewer', user.id, { rejection_reason: text.slice(0, 2000) });
  return { error: null };
}

function ownerStats(db) {
  const rows = db.prepare('SELECT status, COUNT(*) AS n FROM applications GROUP BY status').all();
  const by = Object.fromEntries(rows.map((r) => [r.status, r.n]));
  const sum = (keys) => keys.reduce((s, k) => s + (by[k] || 0), 0);
  return {
    customers: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'").get().n,
    reviewers: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'reviewer' AND active = 1").get().n,
    total: sum(Object.keys(by)),
    done: by.report_released || 0,
    inProcess: sum([...IN_PROCESS]),
    awaitingPayment: sum(['draft', 'payment_pending']),
    rejected: by.rejected || 0,
    cancelled: by.cancelled || 0,
    byStatus: by,
    revenue: db.prepare("SELECT COALESCE(SUM(amount_pkr),0) AS s FROM payments WHERE status = 'success'").get().s,
    byCategory: db.prepare(`SELECT k.name, COUNT(a.id) AS n FROM categories k LEFT JOIN applications a ON a.category_id = k.id
                            AND a.status NOT IN ('draft','payment_pending','cancelled') GROUP BY k.id ORDER BY k.id`).all(),
  };
}

module.exports = {
  DOC_TYPES, MAX_UPLOAD_BYTES, getApplication, getApplicationFor, listForCustomer, listForReviewer, listAll,
  createApplication, saveAnswers, documentsFor, proceedToPayment, backToDraft, cancel, pay, paymentsFor,
  canUpload, addDocument, deleteDocument, getDocumentFor, assignReviewer, requestInfo, resubmit, reject, ownerStats,
};
