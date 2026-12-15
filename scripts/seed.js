'use strict';
/**
 * Creates the reference catalogue and staff accounts from environment variables (.env).
 * Usage: npm run seed
 */
const path = require('node:path');
const { loadEnv } = require('../src/env');

loadEnv();
const { openDatabase } = require('../src/db');
const { seedCatalog } = require('../src/seed-data');
const { ensureStaffAccounts } = require('../src/seed-accounts');

const db = openDatabase(process.env.DB_PATH || path.join(__dirname, '..', 'data', 'app.db'));
console.log(seedCatalog(db) ? 'Catalogue seeded (7 countries x 4 categories, sample rules).' : 'Catalogue already present.');
if (!ensureStaffAccounts(db)) process.exitCode = 1;
