import fs from "node:fs";
import assert from "node:assert/strict";

const files = ["legal-monitoring/corpus/core-laws-tranche-01.json", "legal-monitoring/corpus/core-laws-tranche-01b.json"];
const corpora = files.map(file => JSON.parse(fs.readFileSync(file, "utf8")));
assert.ok(corpora.reduce((n, c) => n + c.documents.length, 0) >= 5);
const all = corpora.flatMap(c => c.documents);
assert.equal(new Set(all.map(d => d.id)).size, all.length);
for (const d of all) {
  assert.ok(d.sources?.length > 0);
  assert.ok(["partially_verified","officially_verified","unverified"].includes(d.verification.level));
  assert.ok(d.provisions?.length > 0);
}
console.log("Core corpus regression tests passed");
