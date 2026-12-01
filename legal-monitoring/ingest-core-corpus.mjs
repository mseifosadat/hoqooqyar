import fs from "node:fs";
import path from "node:path";

const root = path.resolve(".");
const corpusDir = path.join(root, "legal-monitoring", "corpus");
const files = fs.readdirSync(corpusDir).filter(name => /^core-laws-tranche-.*\.json$/.test(name)).sort();
if (files.length === 0) throw new Error("No core-law corpus files found");

const documentIds = new Set();
let total = 0;
for (const name of files) {
  const data = JSON.parse(fs.readFileSync(path.join(corpusDir, name), "utf8"));
  if (!data.corpusId || !Array.isArray(data.documents)) throw new Error("Invalid corpus manifest: " + name);
  for (const doc of data.documents) {
    if (!doc.id || documentIds.has(doc.id)) throw new Error("Duplicate/missing document id: " + doc.id);
    documentIds.add(doc.id);
    if (!doc.title || !doc.documentType || !doc.text) throw new Error("Incomplete document: " + doc.id);
    if (!doc.verification?.level) throw new Error("Missing verification level: " + doc.id);
    if (!Array.isArray(doc.sources) || doc.sources.length === 0) throw new Error("Missing provenance: " + doc.id);
    const provisionIds = new Set();
    for (const p of doc.provisions ?? []) {
      if (!p.id || provisionIds.has(p.id)) throw new Error("Duplicate/missing provision id: " + doc.id);
      provisionIds.add(p.id);
    }
    total++;
  }
}
console.log("Core corpus ingestion check passed:", files.length, "files,", total, "documents");
