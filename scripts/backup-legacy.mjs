import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
mkdirSync('data/legacy-backup', { recursive: true });
if (!existsSync('data/legacy-backup/flow.sqlite')) {
  const db = new DatabaseSync('data/flow.sqlite', { readOnly: true });
  db.exec("VACUUM INTO 'data/legacy-backup/flow.sqlite'");
  db.close();
}
console.log('Legacy database backup ready.');
