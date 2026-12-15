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
const auth = require('../src/services/auth');

const db = openDatabase(process.env.DB_PATH || path.join(__dirname, '..', 'data', 'app.db'));
console.log(seedCatalog(db) ? 'Catalogue seeded (7 countries x 4 categories, sample rules).' : 'Catalogue already present.');

function ensureUser(emailVar, passVar, fullName, role) {
  const email = process.env[emailVar];
  const password = process.env[passVar];
  if (!email || !password) { console.log(`Skipping ${role}: set ${emailVar} and ${passVar} in .env`); return; }
  const errors = auth.validateCredentials({ email, password });
  if (Object.keys(errors).length) { console.error(`Cannot create ${role}:`, Object.values(errors).join('; ')); process.exitCode = 1; return; }
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email.toLowerCase())) { console.log(`${role} ${email} already exists.`); return; }
  auth.createUser(db, { email, password, fullName, role });
  console.log(`Created ${role}: ${email}`);
}

ensureUser('SEED_OWNER_EMAIL', 'SEED_OWNER_PASSWORD', 'Business Owner', 'owner');
ensureUser('SEED_REVIEWER_EMAIL', 'SEED_REVIEWER_PASSWORD', 'Demo Reviewer', 'reviewer');
