import fs from "node:fs";
import assert from "node:assert/strict";

const file = "legal-monitoring/corpus/core-laws-tranche-01.json";
const corpus = JSON.parse(fs.readFileSync(file, "utf8"));
assert.ok(corpus.documents.length >= 3);
assert.equal(new Set(corpus.documents.map(d => d.id)).size, corpus.documents.length);
for (const d of corpus.documents) {
  assert.ok(d.sources?.length > 0);
  assert.ok(["partially_verified","officially_verified","unverified"].includes(d.verification.level));
  assert.ok(d.provisions?.length > 0);
}
console.log("Core corpus regression tests passed");
