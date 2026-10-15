import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const studyRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(studyRoot, '..');
// Only these learning sources enter the static bundle. No directory glob or runtime file API.
const files = {
  app: 'frontend/src/App.tsx',
  main: 'frontend/src/main.tsx',
  page: 'frontend/src/pages/AuthPage.tsx',
  workspace: 'frontend/src/pages/WorkspacePage.tsx',
  api: 'frontend/src/api/auth.ts',
  types: 'frontend/src/types/auth.ts',
  controller: 'backend/src/main/java/dev/flow/auth/AuthController.java',
  service: 'backend/src/main/java/dev/flow/auth/AuthService.java',
  dto: 'backend/src/main/java/dev/flow/auth/AuthDtos.java',
  account: 'backend/src/main/java/dev/flow/user/Account.java',
  repository: 'backend/src/main/java/dev/flow/user/AccountRepository.java',
  security: 'backend/src/main/java/dev/flow/security/SecurityConfig.java',
  encoder: 'backend/src/main/java/dev/flow/security/FlowPasswordEncoder.java',
  upgrade: 'backend/src/main/java/dev/flow/security/PasswordUpgradeService.java',
  filter: 'backend/src/main/java/dev/flow/security/RequestProtectionFilter.java',
  cookie: 'backend/src/main/java/dev/flow/security/FlowCookieSerializer.java',
  errors: 'backend/src/main/java/dev/flow/common/ApiErrors.java',
  schema: 'backend/src/main/resources/db/migration/V1__accounts_and_sessions.sql',
};
export const sourcePaths = Object.values(files).map(path => resolve(repoRoot, path).replaceAll('\\', '/'));

export function generateSources() {
  const sources = Object.fromEntries(Object.entries(files).map(([key, path]) => {
    const code = readFileSync(resolve(repoRoot, path), 'utf8').replaceAll('\r\n', '\n');
    return [key, { path, code, hash: createHash('sha256').update(code).digest('hex').slice(0, 12) }];
  }));
  const output = resolve(studyRoot, 'src/generated');
  mkdirSync(output, { recursive: true });
  const value = JSON.stringify(sources, null, 2) + '\n';
  const destination = resolve(output, 'sources.json');
  let previous;
  try { previous = readFileSync(destination, 'utf8'); } catch { /* first generation */ }
  if (previous !== value) writeFileSync(destination, value, 'utf8');
  return sources;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = generateSources();
  process.stdout.write(`Learning sources ready: ${Object.keys(result).length} files\n`);
}
