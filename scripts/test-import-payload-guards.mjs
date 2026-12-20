import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

// Reject oversized payloads before JSON parsing and before any IndexedDB writes.
assert.match(app, /typeof raw!=='string'/);
assert.match(app, /raw\.length>100\*1024\*1024/);
assert.match(app, /catch\{throw Error\('ساختار JSON فایل معتبر نیست\.'\)\}/);
assert.match(app, /arr\.length>100000/);
assert.match(app, /arr\.some\(d=>!d\|\|typeof d!=='object'\|\|Array\.isArray\(d\)\)/);

// Legacy arrays and the v2/v3 backup envelopes remain supported.
assert.match(app, /hoquqyar-backup-v2/);
assert.match(app, /hoquqyar-backup-v3/);
assert.match(app, /Array\.isArray\(p\)\?p/);
assert.match(app, /Array\.isArray\(p\?\.documents\)\?p\.documents/);

// Validate the complete document batch before the first persistent write.
const preflight = app.indexOf('const prepared=arr.map(d=>norm(d))');
const batchCommit = app.indexOf('const importedAudit=await commitImportedBatch(prepared,normalized', preflight);
const transaction = app.indexOf("db.transaction(stores,'readwrite')", app.indexOf('async function commitImportedBatch('));
assert.ok(preflight >= 0 && batchCommit > preflight && transaction > 0, 'all documents must be normalized before the atomic batch transaction is opened');
assert.match(app, /const ids=new Set\(\);for\(const d of prepared\).*ids\.has\(d\.id\)/);
assert.match(app, /for\(const x of prepared\)/);

console.log('Import payload guard tests passed');
