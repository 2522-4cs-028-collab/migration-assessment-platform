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
// Express 5 calls this callback with an error too (e.g. port already in use), so check it.
app.listen(port, (err) => {
  if (err) {
    console.error(err.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Close the other copy of the app or set PORT in .env.`
      : err);
    process.exit(1);
  }
  console.log(`Migration Assessment Platform running at http://localhost:${port}`);
});
