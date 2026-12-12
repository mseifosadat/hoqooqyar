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

console.log('Import payload guard tests passed');
