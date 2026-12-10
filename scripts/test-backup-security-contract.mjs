import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

// Backup compatibility is intentionally additive: old JSON arrays and v2/v3
// envelopes remain accepted, while exports use the current structured format.
assert.match(app, /hoquqyar-backup-v2/);
assert.match(app, /hoquqyar-backup-v3/);
assert.match(app, /format:'hoquqyar-backup-v3'/);
assert.match(app, /Array\.isArray\(p\)/);
assert.match(app, /normalized\[s\]\.filter\(r=>r\.documentId===x\.id\)/);

// Imported links must remain HTTP(S); executable schemes are not accepted.
assert.ok(app.includes("safeUrl=u=>/^https?:"), 'URL allowlist must restrict links to HTTP(S)');
assert.match(app, /rel="noopener"/);

// Preserve normalized child records and verification history through export.
for (const store of ['provisions','versions','relations','sources','verificationEvents']) {
  assert.match(app, new RegExp(store));
}
assert.match(app, /verificationEvents:Array\.isArray\(d\.verificationEvents\)/);
assert.match(app, /normalized,audit:audits/);
assert.match(app, /async function importAuditHistory\(rows\)/);
assert.match(app, /isBackup\?await importAuditHistory\(p\.audit\):0/);
assert.match(app, /s\.add\(record\)/);
assert.match(app, /Number\.isNaN\(Date\.parse\(row\.at\)\)/);

assert.match(app, /rows\\.length>100000/, 'audit import must have a record-count limit');
assert.match(app, /row\\.id\\.length>256/, 'audit identifiers must be bounded');
assert.match(app, /row\\.action\\.length>2000/, 'audit action input must be bounded');
assert.match(app, /row\\.detail\\.length>20000/, 'audit detail input must be bounded');
assert.ok(app.includes('read.onerror=()=>{try{t.abort()}catch{};no(read.error)}'), 'read failure must abort the write transaction');

console.log('Backup and import security contract tests passed');
