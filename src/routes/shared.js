'use strict';
const path = require('node:path');
const express = require('express');
const { requireRole } = require('../app');
const apps = require('../services/applications');

const router = express.Router();

/** Private document download: owning customer or assigned reviewer only (checked in the service). */
router.get('/documents/:id', requireRole('customer', 'reviewer'), (req, res) => {
  const doc = apps.getDocumentFor(req.app.locals.db, req.user, req.params.id);
  res.set('Cache-Control', 'private, no-store');
  res.set('Content-Disposition', `inline; filename="${doc.original_name.replace(/"/g, '')}"`);
  res.type(doc.mime_type);
  res.sendFile(path.resolve(req.app.locals.uploadDir, doc.stored_name));
});

module.exports = router;
