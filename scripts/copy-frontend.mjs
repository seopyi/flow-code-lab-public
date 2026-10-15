import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, sep } from 'node:path';
const expected = resolve('backend/src/main/resources/static');
if (!expected.startsWith(resolve('backend/src/main/resources') + sep)) throw new Error('Unexpected static output path');
rmSync(expected, { recursive: true, force: true });
mkdirSync(expected, { recursive: true });
cpSync('frontend/dist', expected, { recursive: true });
console.log('Frontend build copied to Spring static resources.');
