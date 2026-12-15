'use strict';
const express = require('express');
const auth = require('../services/auth');
const catalog = require('../services/catalog');

const router = express.Router();

const HOME = { customer: '/customer', reviewer: '/reviewer', owner: '/owner' };

router.get('/', (req, res) => {
  if (req.user) return res.redirect(HOME[req.user.role]);
  return res.render('index', { fee: catalog.getFee(req.app.locals.db) });
});

router.get('/signup', (req, res) => {
  if (req.user) return res.redirect(HOME[req.user.role]);
  res.render('signup', { errors: {}, values: {}, preCsrf: res.preCsrf() });
});

router.post('/signup', (req, res) => {
  const db = req.app.locals.db;
  const { email, password, confirm, fullName } = req.body;
  const errors = auth.validateCredentials({ email, password, fullName });
  if (!errors.password && password !== confirm) errors.confirm = 'Passwords do not match';
  if (Object.keys(errors).length) return res.status(400).render('signup', { errors, values: { email, fullName }, preCsrf: res.preCsrf() });
  try {
    // Public signup always creates a Customer. Staff accounts are created by the Business Owner.
    const id = auth.createUser(db, { email, password, fullName, role: 'customer' });
    res.startSession(id);
    return res.redirect('/customer/profile?msg=Welcome! Please complete your profile.');
  } catch (e) {
    if (e.status === 409) return res.status(409).render('signup', { errors: { email: e.message }, values: { email, fullName }, preCsrf: res.preCsrf() });
    throw e;
  }
});

router.get('/login', (req, res) => {
  if (req.user) return res.redirect(HOME[req.user.role]);
  res.render('login', { error: null, email: '', preCsrf: res.preCsrf() });
});

router.post('/login', (req, res) => {
  const user = auth.authenticate(req.app.locals.db, req.body.email, req.body.password);
  if (!user) return res.status(401).render('login', { error: 'Incorrect email or password', email: req.body.email || '', preCsrf: res.preCsrf() });
  res.startSession(user.id);
  return res.redirect(HOME[user.role]);
});

router.post('/logout', (req, res) => {
  res.endSession();
  res.redirect('/login?msg=You have been logged out.');
});

module.exports = router;
