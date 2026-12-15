'use strict';
const path = require('node:path');
const { loadEnv } = require('./env');

loadEnv();
const { openDatabase } = require('./db');
const { seedCatalog } = require('./seed-data');
const { createApp } = require('./app');

const root = path.join(__dirname, '..');
const db = openDatabase(process.env.DB_PATH || path.join(root, 'data', 'app.db'));
seedCatalog(db);

const app = createApp({
  db,
  uploadDir: process.env.UPLOAD_DIR || path.join(root, 'uploads'),
  cookieSecure: process.env.COOKIE_SECURE === '1',
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Migration Assessment Platform running at http://localhost:${port}`));
