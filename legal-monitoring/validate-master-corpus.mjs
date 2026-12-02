import fs from "node:fs";
import path from "node:path";

const root = path.resolve(".");
const dir = path.join(root, "legal-monitoring", "corpus");
const manifest = JSON.parse(fs.readFileSync(path.join(dir, "master-manifest.json"), "utf8"));
const files = fs.readdirSync(dir).filter(n => /^core-laws-tranche-.*\.json$/.test(n)).sort();

const docs = [];
for (const file of files) {
  const corpus = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
  for (const doc of corpus.documents ?? []) docs.push({ ...doc, _corpusFile: file });
}

const ids = new Set();
const errors = [];
for (const d of docs) {
  if (ids.has(d.id)) errors.push("duplicate document id: " + d.id);
  ids.add(d.id);
  if (!d.sources?.length) errors.push("missing source provenance: " + d.id);
  if (!d.verification?.level) errors.push("missing verification: " + d.id);
  for (const r of d.relations ?? []) {
    if (!r.targetDocumentId) errors.push("relation without target: " + d.id);
  }
}

const generatedPath = path.join(dir, "generated", "core-laws.json");
if (fs.existsSync(generatedPath)) {
  const generated = JSON.parse(fs.readFileSync(generatedPath, "utf8"));
  if (generated.status !== "secondary_source_ingested_pending_official_verification") errors.push("generated corpus has unexpected verification status");
  const generatedIds = new Set();
  for (const d of generated.documents ?? []) {
    if (generatedIds.has(d.id)) errors.push("duplicate generated document id: " + d.id);
    generatedIds.add(d.id);
    if (d.verification?.level !== "partially_verified") errors.push("generated document is not explicitly partially_verified: " + d.id);
    if (!d.sources?.some(s => s.sourceId === "SRC-LEXIFINA-IRAN-LAW")) errors.push("generated document missing upstream provenance: " + d.id);
  }
}

if (!manifest.documentFamilies?.length) errors.push("no document families");
if (errors.length) throw new Error(errors.join("\n"));

console.log(JSON.stringify({
  status:"ok",
  corpusFiles:files.length,
  documents:docs.length,
  generatedCorpus:fs.existsSync(generatedPath),
  families:manifest.documentFamilies.length,
  message:"Master corpus contract passed; no destructive overwrite is performed."
},null,2));
