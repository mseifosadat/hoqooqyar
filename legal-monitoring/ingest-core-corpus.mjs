import fs from "node:fs";
import path from "node:path";

const root = path.resolve(".");
const input = path.join(root, "legal-monitoring/corpus/core-laws-tranche-01.json");
const data = JSON.parse(fs.readFileSync(input, "utf8"));

if (!data.corpusId || !Array.isArray(data.documents)) throw new Error("Invalid corpus manifest");

const ids = new Set();
for (const doc of data.documents) {
  if (!doc.id || ids.has(doc.id)) throw new Error("Duplicate/missing document id: " + doc.id);
  ids.add(doc.id);
  if (!doc.title || !doc.documentType || !doc.text) throw new Error("Incomplete document: " + doc.id);
  if (!doc.verification?.level) throw new Error("Missing verification level: " + doc.id);
  if (!Array.isArray(doc.sources) || doc.sources.length === 0) throw new Error("Missing provenance: " + doc.id);
  const provisionIds = new Set();
  for (const p of doc.provisions ?? []) {
    if (!p.id || provisionIds.has(p.id)) throw new Error("Duplicate/missing provision id: " + doc.id);
    provisionIds.add(p.id);
  }
}
console.log("Core corpus ingestion check passed:", data.documents.length, "documents");
