import { scryptSync } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
const salt = '00112233445566778899aabbccddeeff';
const hash = scryptSync('Flow-test-2026!', salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('hex');
mkdirSync('backend/src/test/resources', { recursive: true });
writeFileSync('backend/src/test/resources/node-scrypt-fixture.txt', `${salt}:${hash}\n`);
