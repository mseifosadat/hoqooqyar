import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

// Backup compatibility remains additive across legacy arrays and v2/v3 envelopes.
assert.match(app, /hoquqyar-backup-v2/);
assert.match(app, /hoquqyar-backup-v3/);
assert.match(app, /format:'hoquqyar-backup-v3'/);
assert.match(app, /Array\\.isArray\\(p\\)/);
assert.match(app, /normalized\\[s\\]\\.filter\\(r=>r\\.documentId===x\\.id\\)/);

// Imported links are restricted to HTTP(S), and external links use noopener.
assert.ok(app.includes("safeUrl=u=>/^https?:"));
assert.match(app, /rel="noopener"/);

// Normalized records and verification history remain part of backup export/import.
for (const store of ['provisions','versions','relations','sources','verificationEvents']) {
  assert.match(app, new RegExp(store));
}
assert.match(app, /verificationEvents:Array\\.isArray\\(d\\.verificationEvents\\)/);
assert.match(app, /normalized,audit:audits/);

// Audit history is restored inside the same multi-store import transaction.
assert.match(app, /async function commitImportedBatch\\(prepared,normalized,auditRows,name,isBackup\\)/);
assert.match(app, /const stores=\\[STORE,\\.\\.\\.CHILD_STORES,AUDIT\\]/);
assert.match(app, /auditRead=auditStore\\.getAll\\(\\)/);
assert.match(app, /for\\(const row of auditRows\\)/);
assert.match(app, /auditStore\\.add\\(record\\)/);
assert.match(app, /auditRead\\.onerror=\\(\\)=>\\{try\\{t\\.abort\\(\\)\\}catch\\{\\}\\}/);
assert.match(app, /t\\.onabort=\\(\\)=>no\\(t\\.error\\|\\|new Error\\('Import batch transaction aborted'\\)\\)/);

// Untrusted audit records are bounded and malformed dates are skipped.
assert.match(app, /if\\(rows\\.length>100000\\)/);
assert.match(app, /row\\.id\\.length>256/);
assert.match(app, /row\\.action\\.length>2000/);
assert.match(app, /row\\.detail\\.length>20000/);
assert.match(app, /Number\\.isNaN\\(Date\\.parse\\(row\\.at\\)\\)/);

console.log('Backup and import security contract tests passed');
