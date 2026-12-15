'use strict';
/**
 * Vercel entry point (serverless). See docs/deployment.md, Option C.
 * Vercel only allows writing to /tmp, and /tmp is cleared whenever the function restarts,
 * so the database and uploads are temporary there. The catalogue and the SEED_* staff
 * accounts are re-created automatically on every cold start.
 */
const path = require('node:path');
const os = require('node:os');
const { openDatabase } = require('../src/db');
const { seedCatalog } = require('../src/seed-data');
const { ensureStaffAccounts } = require('../src/seed-accounts');
const { createApp } = require('../src/app');

const tmp = os.tmpdir();
const db = openDatabase(process.env.DB_PATH || path.join(tmp, 'app.db'));
seedCatalog(db);
ensureStaffAccounts(db);

module.exports = createApp({
  db,
  uploadDir: process.env.UPLOAD_DIR || path.join(tmp, 'uploads'),
  cookieSecure: process.env.COOKIE_SECURE !== '0',
});
