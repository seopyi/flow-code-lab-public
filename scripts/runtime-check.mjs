import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { connect } from './database.mjs';
const stateFile = 'data/runtime/auth-probe.json';
const resume = process.argv.includes('--resume');
const state = resume ? JSON.parse(readFileSync(stateFile, 'utf8')) : { email: `runtime-${randomUUID()}@example.test`, password: randomBytes(16).toString('hex'), cookies: {} };
async function call(path, body) {
  const headers = { Cookie: Object.entries(state.cookies).map(([k,v]) => `${k}=${v}`).join('; '), Origin: 'http://localhost:2005' };
  if (body) {
    const token = await call('csrf');
    headers[token.data.headerName] = token.data.token;
    headers.Cookie = Object.entries(state.cookies).map(([k,v]) => `${k}=${v}`).join('; ');
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(`http://localhost:2005/api/auth/${path}`, { method: body ? 'POST' : 'GET', headers, ...(body ? { body: JSON.stringify(body) } : {}) });
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(';')[0]; const split = pair.indexOf('=');
    state.cookies[pair.slice(0,split)] = pair.slice(split+1);
  }
  return { status: response.status, data: await response.json() };
}
if (!resume) {
  assert.equal((await fetch('http://localhost:2005/login')).status,200);
  assert.equal((await fetch('http://localhost:2005/signup')).status,200);
  assert.equal((await call('me')).status,401);
  const signup = await call('signup', { name: '실행 확인', email: state.email, password: state.password, passwordConfirm: state.password });
  assert.equal(signup.status,201,JSON.stringify(signup.data));
  assert.equal((await call('me')).status,200);
  writeFileSync(stateFile,JSON.stringify(state));
  console.log('Runtime check: pages, signup and authenticated account lookup passed. Restart the server, then run --resume.');
} else {
  const me=await call('me'); assert.equal(me.status,200); assert.equal(me.data.user.email,state.email);
  assert.equal((await call('logout',{})).status,200);
  assert.equal((await call('me')).status,401);
  const db=await connect();
  await db.execute('DELETE FROM users WHERE email=?',[state.email]); await db.end();
  if (existsSync(stateFile)) unlinkSync(stateFile);
  console.log('Runtime check: session survived server restart; logout revoked access. Disposable test account removed.');
}
