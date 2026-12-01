import fs from "node:fs";
import assert from "node:assert/strict";
const p="legal-monitoring/corpus/generated/core-laws.json";
assert.ok(fs.existsSync(p),"generated corpus is missing");
const c=JSON.parse(fs.readFileSync(p,"utf8"));
assert.ok(Array.isArray(c.documents));
for (const d of c.documents) {
  assert.ok(d.id && d.title && d.text.length>0);
  assert.equal(d.verification.level,"partially_verified");
  assert.ok(d.sources.some(s=>s.sourceId==="SRC-QAVANIN-CANDIDATE"));
  assert.ok(d.sources.some(s=>s.sourceId==="SRC-RRK-CANDIDATE"));
  assert.ok(d.provisions.length>0);
}
console.log("Core corpus builder test passed: "+c.documents.length+" documents.");
