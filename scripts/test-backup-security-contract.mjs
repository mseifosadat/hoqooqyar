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

console.log('Backup and import security contract tests passed');
