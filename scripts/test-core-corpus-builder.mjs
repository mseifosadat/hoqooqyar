import fs from "node:fs";
import assert from "node:assert/strict";

const file="legal-monitoring/corpus/generated/core-laws.json";
assert.ok(fs.existsSync(file),"generated core corpus is missing; run the builder first");
const corpus=JSON.parse(fs.readFileSync(file,"utf8"));
assert.equal(corpus.status,"secondary_source_ingested_pending_official_verification");
assert.equal(corpus.upstream.repository,"lexifina/iran-law");
assert.ok(Array.isArray(corpus.documents) && corpus.documents.length>0,"builder produced no documents");

const ids=new Set();
for (const d of corpus.documents) {
  assert.ok(d.id && d.title && d.text,"generated document is incomplete");
  assert.ok(!ids.has(d.id),"duplicate generated document id: "+d.id);
  ids.add(d.id);
  assert.equal(d.verification?.level,"partially_verified");
  assert.ok(Array.isArray(d.sources) && d.sources.length>=3);
  assert.ok(d.sources.some(s=>s.sourceId==="SRC-LEXIFINA-IRAN-LAW" && s.sourceType==="secondary"));
  assert.ok(d.sources.some(s=>s.sourceId==="SRC-QAVANIN-CANDIDATE" && s.sourceType==="official_database"));
  assert.ok(d.sources.some(s=>s.sourceId==="SRC-RRK-CANDIDATE" && s.sourceType==="official_gazette"));
  assert.ok(Array.isArray(d.provisions) && d.provisions.length>0);
  assert.ok(d.provisions.every(p=>p.kind==="article" && p.text));
}
const families=new Set(corpus.documents.map(d=>d.familyId));
assert.ok(families.size>=5,"builder covered fewer than five legal families");
console.log("Generated core corpus tests passed: "+corpus.documents.length+" documents across "+families.size+" families.");
