'use strict';
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const auth = require('./services/auth');
const { STATUS } = require('./domain/workflow');

const COOKIE = 'sid';

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/**
 * Build the Express app. config: { db, uploadDir, cookieSecure }
 */
function createApp({ db, uploadDir, cookieSecure = false }) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.disable('x-powered-by');
  app.locals.db = db;
  app.locals.uploadDir = uploadDir;
  // Changes on every start, so browsers fetch fresh CSS/JS after a deploy (static files are cached for 1 h).
  app.locals.assetVersion = Date.now().toString(36);
  app.locals.STATUS = STATUS;

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; form-action 'self'",
    });
    next();
  });
  app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
  app.use(express.urlencoded({ extended: true, limit: '200kb' }));

  // Session from cookie
  app.use((req, res, next) => {
    const token = parseCookies(req.headers.cookie)[COOKIE];
    const session = auth.getSession(db, token);
    req.session = session;
    req.user = session?.user || null;
    res.locals.user = req.user;
    res.locals.csrf = session?.csrf || '';
    res.locals.flash = req.query.msg ? String(req.query.msg).slice(0, 200) : null;
    res.locals.path = req.path;
    next();
  });

  req_helpers(app, cookieSecure);

  // CSRF: every state-changing urlencoded request must carry the session token.
  // Multipart uploads are checked in their route after the body is parsed.
  app.use((req, res, next) => {
    if (req.method !== 'POST' || req.is('multipart/form-data')) return next();
    if (!req.session) {
      // Anonymous forms (login/signup) are protected by a double-submit cookie.
      const cookieToken = parseCookies(req.headers.cookie).pre_csrf;
      if (!safeEqual(cookieToken, req.body?._csrf)) return res.status(403).render('error', { status: 403, message: 'Your form expired. Please go back and try again.' });
      return next();
    }
    if (!safeEqual(req.session.csrf, req.body?._csrf)) return res.status(403).render('error', { status: 403, message: 'Your form expired. Please go back and try again.' });
    return next();
  });

  app.use(require('./routes/auth'));
  app.use('/customer', require('./routes/customer'));
  app.use('/reviewer', require('./routes/reviewer'));
  app.use('/owner', require('./routes/owner'));
  app.use(require('./routes/shared'));

  app.use((req, res) => res.status(404).render('error', { status: 404, message: 'Page not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 400 : 500);
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is larger than 5 MB' : (status < 500 ? err.message : 'Something went wrong. Please try again.');
    if (status >= 500) console.error(err);
    res.status(status).render('error', { status, message });
  });
  return app;
}

function req_helpers(app, cookieSecure) {
  app.use((req, res, next) => {
    res.startSession = (userId) => {
      const { token } = auth.createSession(req.app.locals.db, userId);
      res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: cookieSecure, path: '/', maxAge: 8 * 3600 * 1000 });
    };
    res.endSession = () => {
      if (req.session) auth.destroySession(req.app.locals.db, req.session.token);
      res.clearCookie(COOKIE, { path: '/' });
    };
    res.preCsrf = () => {
      let t = parseCookies(req.headers.cookie).pre_csrf;
      if (!t || !/^[a-f0-9]{48}$/.test(t)) {
        t = crypto.randomBytes(24).toString('hex');
        res.cookie('pre_csrf', t, { httpOnly: true, sameSite: 'strict', secure: cookieSecure, path: '/' });
      }
      return t;
    };
    next();
  });
}

/** Route guard: require login and one of the given roles. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.redirect('/login');
    if (!roles.includes(req.user.role)) return res.status(403).render('error', { status: 403, message: 'You do not have access to this page' });
    return next();
  };
}

/** For multipart routes: verify CSRF after multer has parsed the body. */
function checkCsrfAfterUpload(req, res, next) {
  if (!req.session || !safeEqual(req.session.csrf, req.body?._csrf)) {
    return res.status(403).render('error', { status: 403, message: 'Your form expired. Please go back and try again.' });
  }
  return next();
}

module.exports = { createApp, requireRole, checkCsrfAfterUpload };
