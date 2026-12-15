'use strict';
const auth = require('./services/auth');

/**
 * Create the owner, reviewer and optional demo customer accounts from SEED_* environment variables if they do not exist.
 * Used by `npm run seed` and by the Vercel entry point (whose database starts empty).
 * Returns true when every configured account is valid.
 */
function ensureStaffAccounts(db, log = console.log) {
  let ok = true;
  const accounts = [
    ['SEED_OWNER_EMAIL', 'SEED_OWNER_PASSWORD', 'Business Owner', 'owner'],
    ['SEED_REVIEWER_EMAIL', 'SEED_REVIEWER_PASSWORD', 'Demo Reviewer', 'reviewer'],
    // Optional ready-made customer for demos; other customers still sign up themselves.
    ['SEED_CUSTOMER_EMAIL', 'SEED_CUSTOMER_PASSWORD', 'Demo Customer', 'customer'],
  ];
  for (const [emailVar, passVar, fullName, role] of accounts) {
    const email = process.env[emailVar];
    const password = process.env[passVar];
    if (!email || !password) { log(`Skipping ${role}: set ${emailVar} and ${passVar}`); continue; }
    const errors = auth.validateCredentials({ email, password });
    if (Object.keys(errors).length) { console.error(`Cannot create ${role}:`, Object.values(errors).join('; ')); ok = false; continue; }
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email.toLowerCase())) { log(`${role} ${email} already exists.`); continue; }
    auth.createUser(db, { email, password, fullName, role });
    log(`Created ${role}: ${email}`);
  }
  return ok;
}

module.exports = { ensureStaffAccounts };
