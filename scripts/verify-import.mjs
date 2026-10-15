import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { connect } from './database.mjs';
const old = new DatabaseSync('data/flow.sqlite', { readOnly: true });
const users = old.prepare('SELECT name,email,password_hash,created_at FROM users').all();
const db = await connect();
try {
  for (const user of users) {
    const [rows] = await db.execute('SELECT name,password_hash,created_at FROM users WHERE email=?',[user.email]);
    assert.equal(rows.length,1);
    assert.equal(rows[0].name,user.name);
    assert.equal(rows[0].password_hash,user.password_hash);
    assert.equal(new Date(rows[0].created_at).getTime(),new Date(user.created_at).getTime());
  }
  console.log(`Legacy import verified: ${users.length} account(s), original names, hashes and creation dates preserved.`);
} finally { old.close(); await db.end(); }
