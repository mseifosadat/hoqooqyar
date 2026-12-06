import fs from 'node:fs';
import assert from 'node:assert/strict';

const manifest = JSON.parse(fs.readFileSync('legal-monitoring/corpus/master-manifest.json', 'utf8'));
const families = manifest.documentFamilies;
assert.ok(Array.isArray(families) && families.length >= 10, 'Expected a maintained legal-family coverage plan');
assert.equal(new Set(families.map(x => x.familyId)).size, families.length, 'Family identifiers must be unique');
assert.equal(new Set(families.map(x => x.priority)).size, families.length, 'Family priorities must be unique');
for (const family of families) {
  assert.match(family.familyId, /^[a-z][a-z0-9-]*$/);
  assert.ok(Number.isInteger(family.priority) && family.priority > 0);
  assert.ok(family.title && family.title.trim());
}
assert.match(manifest.status, /ingestion_in_progress|ready_for_review/);
assert.ok(manifest.policy.secondarySources.includes('officially_verified'));
assert.ok(manifest.policy.historicalVersions.includes('مستقل'));
assert.ok(manifest.policy.validity.includes('منبع رسمی'));
assert.ok(manifest.policy.relationships.includes('راستی‌آزمایی'));
console.log('Master corpus manifest tests passed:', families.length, 'families');
