import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { connect } from './database.mjs';
if (!existsSync('data/flow.sqlite')) { console.log('No legacy database to import.'); process.exit(0); }
const old = new DatabaseSync('data/flow.sqlite', { readOnly: true });
const users = old.prepare('SELECT name, email, password_hash, created_at FROM users ORDER BY id').all();
const db = await connect();
let imported = 0;
try {
  await db.beginTransaction();
  for (const user of users) {
    const [rows] = await db.execute('SELECT id FROM users WHERE email = ?', [user.email]);
    if (rows.length) continue;
    await db.execute('INSERT INTO users (name,email,password_hash,created_at) VALUES (?,?,?,?)', [user.name,user.email,user.password_hash,new Date(user.created_at)]);
    imported++;
  }
  await db.commit();
  console.log(`Legacy account import: ${imported} added, ${users.length - imported} already present.`);
} catch (error) { await db.rollback(); console.error('Legacy import failed; transaction rolled back.'); process.exitCode = 1; }
finally { old.close(); await db.end(); }
