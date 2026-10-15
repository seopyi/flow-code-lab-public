import test from 'node:test';
import assert from 'node:assert/strict';
import { lessons, steps, selectionFromHash } from '../src/lessons.ts';
import { locateSource, sources } from '../src/model.ts';
import { designs } from '../src/designs.ts';
import { emptyState, mergeStudyState, parseStudyState } from '../src/storage.ts';

test('every reviewed step points to a real, present source anchor and an existing design explanation', () => {
  for (const step of Object.values(steps)) {
    const location = locateSource(step.ref);
    assert.ok(location.lines.some(line => line.active), step.id);
    assert.ok(location.focus >= 1 && location.focus <= location.code.split('\n').length, step.id);
    assert.ok(designs[step.design], step.id);
    for (const property of ['detail', 'input', 'output', 'next'] as const) assert.ok(step[property].trim(), `${step.id}.${property}`);
  }
});
test('every path has unique, valid steps and cross-lesson links resolve to an actual scenario', () => {
  for (const lesson of lessons) {
    for (const path of lesson.scenarios) {
      assert.ok(path.steps.length > 0);
      assert.equal(new Set(path.steps).size, path.steps.length, `${lesson.id}/${path.id}`);
      for (const id of path.steps) assert.ok(steps[id], id);
    }
  }
  for (const step of Object.values(steps)) {
    if (!step.related) continue;
    const lesson = lessons.find(item => item.id === step.related!.lesson);
    assert.ok(lesson?.scenarios[0].steps.includes(step.related.step), step.id);
  }
});
test('repeated source statements are located in the intended function, not an earlier logout method', () => {
  const rotation = locateSource(steps['rotate-csrf'].ref);
  const establishLine = sources.controller.code.slice(0, sources.controller.code.indexOf('private void establish')).split('\n').length;
  assert.ok(rotation.focus > establishLine);
  assert.ok(rotation.lines.some(line => line.active && line.text.includes('saveToken(null')));
});
test('invalid form exits before requests, busy and finally; duplicate email exits before saving and authentication', () => {
  const lesson = lessons.find(item => item.id === 'signup')!;
  const invalid = lesson.scenarios.find(item => item.id === 'invalid')!.steps;
  assert.equal(invalid.at(-1), 'invalid');
  for (const excluded of ['post', 'busy', 'finally', 'save']) assert.ok(!invalid.includes(excluded));
  const duplicate = lesson.scenarios.find(item => item.id === 'duplicate')!.steps;
  for (const excluded of ['save', 'db', 'establish', 'set-user', 'navigate']) assert.ok(!duplicate.includes(excluded));
  assert.ok(duplicate.indexOf('domain-error') < duplicate.indexOf('api-error'));
});
test('signup returns from the Service before establishing authentication; failed login never saves a session', () => {
  const signup = lessons[0].scenarios[0].steps;
  assert.ok(signup.indexOf('account-back') < signup.indexOf('establish'));
  assert.ok(signup.indexOf('hash-back') < signup.indexOf('new-account'));
  assert.ok(signup.indexOf('authenticated') < signup.indexOf('session-id'));
  assert.ok(signup.indexOf('context') < signup.indexOf('created'));
  const wrong = lessons[1].scenarios.find(item => item.id === 'wrong')!.steps;
  for (const excluded of ['context', 'session-id', 'set-user', 'navigate']) assert.ok(!wrong.includes(excluded));
  const race = lessons[1].scenarios.find(item => item.id === 'race')!.steps;
  assert.ok(race.includes('upgrade-race'));
  assert.ok(!race.includes('authenticated'));
});
test('existing-session lookup uses no password verification and unauthenticated requests never enter me()', () => {
  const session = lessons[2];
  assert.ok(!session.scenarios[0].steps.includes('matches'));
  const expired = session.scenarios.find(item => item.id === 'expired')!.steps;
  assert.ok(!expired.includes('me-controller'));
  const network = session.scenarios.find(item => item.id === 'network')!.steps;
  assert.ok(network.includes('error-screen'));
  assert.ok(!network.includes('root-route'));
});
test('only allowlisted repository learning sources are bundled, never configuration secrets or database contents', () => {
  assert.equal(Object.keys(sources).length, 18);
  for (const source of Object.values(sources)) {
    assert.ok(/^(frontend\/src\/|backend\/src\/main\/(java\/|resources\/db\/migration\/))/.test(source.path));
    assert.ok(!/(\.env|data\/|application\.yml|node_modules)/.test(source.path));
    assert.match(source.hash, /^[a-f0-9]{12}$/);
  }
});
test('bookmark decoding falls back safely, while valid failure branches and steps are retained', () => {
  assert.deepEqual(selectionFromHash('#login/wrong/matches'), { lesson: 'login', scenario: 'wrong', step: 'matches' });
  assert.deepEqual(selectionFromHash('#made-up/missing/none'), { lesson: 'signup', scenario: 'success', step: 'form' });
  assert.equal(selectionFromHash('#signup/invalid/context').step, 'form');
});
test('learning backups round-trip and reject malformed, unknown-version and oversized content', () => {
  const state = { version: 1 as const, notes: { 'signup/form': '내가 쓴 메모\n반환값 확인' }, read: ['signup/form'] };
  assert.deepEqual(parseStudyState(JSON.stringify(state)), state);
  for (const invalid of ['null', '{}', '{"version":2,"notes":{},"read":[]}', '{"version":1,"notes":{"__proto__":"bad"},"read":[]}', '{"version":1,"notes":{},"read":[4]}']) {
    assert.throws(() => parseStudyState(invalid));
  }
  assert.throws(() => parseStudyState(' '.repeat(1_000_001)));
});
test('confirmed import preserves distinct notes and read flags, replacing only matching note keys', () => {
  const current = { ...emptyState(), notes: { 'signup/form': '원본', 'login/matches': '다른 메모' }, read: ['signup/form'] };
  const incoming = { ...emptyState(), notes: { 'signup/form': '가져온 메모' }, read: ['signup/form', 'login/matches'] };
  assert.deepEqual(mergeStudyState(current, incoming), { version: 1, notes: { 'signup/form': '가져온 메모', 'login/matches': '다른 메모' }, read: ['signup/form', 'login/matches'] });
});
