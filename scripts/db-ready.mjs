import { connect } from './database.mjs';
import { existsSync, unlinkSync } from 'node:fs';
let ready = false;
for (let attempt = 0; attempt < 60; attempt++) {
  try { const db = await connect(); await db.query('SELECT 1'); await db.end(); ready = true; break; }
  catch { await new Promise(resolve => setTimeout(resolve, 500)); }
}
if (!ready) { console.error('Project MySQL connection failed. Check data/runtime/mysql.error.log and .env.'); process.exit(1); }
console.log('Project MySQL connection ready.');
if (existsSync('data/runtime/mysql-bootstrap.sql')) unlinkSync('data/runtime/mysql-bootstrap.sql');
