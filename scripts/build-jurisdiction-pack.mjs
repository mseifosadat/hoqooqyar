import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const code = (process.argv[2] || "").toLowerCase();
const limitArg = process.argv.find(x => x.startsWith("--limit="));
const limit = limitArg ? Math.max(1, Number(limitArg.split("=")[1]) || 100) : 100;
const licenceReviewed = process.argv.includes("--licence-reviewed");
if (!/^(?:[a-z]{2}|eu)$/.test(code)) throw new Error("Use a two-letter jurisdiction code or eu.");
if (!licenceReviewed) throw new Error("Import blocked. Review the upstream README and source-specific reuse terms, then pass --licence-reviewed.");

const root = path.resolve(".cache/lawcodex-" + code);
if (!fs.existsSync(root)) {
  fs.mkdirSync(path.dirname(root), { recursive: true });
  execFileSync("git", ["clone", "--depth", "1", "https://github.com/LawCodex/" + code + ".git", root], { stdio: "inherit" });
}
const readmePath = path.join(root, "README.md");
if (!fs.existsSync(readmePath)) throw new Error("Upstream README missing; cannot establish coverage and provenance.");
const readme = fs.readFileSync(readmePath, "utf8");
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory() && ![".git", "scripts", "_raw"].includes(entry.name)) walk(file);
    else if (entry.isFile() && file.endsWith(".md") && file !== readmePath) files.push(file);
  }
}
walk(root);
function yamlValue(front, key) {
  const match = front.match(new RegExp("^" + key + ":\\s*(.*)$", "m"));
  return match ? match[1].trim().replace(/^['"]|['"]$/g, "") : null;
}
const docs = [];
for (const file of files.slice(0, limit)) {
  const raw = fs.readFileSync(file, "utf8");
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (!match) continue;
  const front = match[1];
  const body = raw.slice(match[0].length).trim();
  const title = yamlValue(front, "title") || path.basename(file, ".md");
  const source = yamlValue(front, "source") || "";
  const type = yamlValue(front, "type") || "other";
  const date = yamlValue(front, "date");
  const identifier = yamlValue(front, "identifier");
  const status = yamlValue(front, "status");
  const text = body.replace(/^#{1,6}\s+/gm, "").replace(/\r/g, "").trim();
  const relativeParts = path.relative(root, file).split(path.sep);
  const language = /^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(relativeParts[0]) ? relativeParts[0] : "und";
  if (!text) continue;
  const types = { treaty: "treaty", regulation: "regulation", directive: "statute", decision: "international_instrument", law: "statute", constitution: "constitution", code: "code" };
  docs.push({
    id: code.toUpperCase() + "-" + (identifier || path.basename(file, ".md")),
    title,
    documentType: types[type] || "other",
    jurisdiction: code.toUpperCase(),
    language,
    identifier,
    adoptionDate: date,
    legalStatus: ["in_force", "in-force", "in force"].includes(String(status || "").toLowerCase()) ? "in_force" : "unknown",
    text,
    provisions: [],
    sources: [{ name: "LawCodex mirror; original source linked", url: source || "https://github.com/LawCodex/" + code, sourceType: "secondary_mirror", authorityLevel: "secondary", licence: null }],
    verification: { level: "partially_verified", basis: "Imported from a third-party Markdown mirror; official source comparison is required.", verifiedAgainstOfficialSource: false },
    licensing: { reuseAllowed: false, commercialUseAllowed: null, licenceName: null, termsUrl: null, reviewStatus: "not_reviewed" }
  });
}
const outputDir = path.resolve("legal-monitoring/global/packs");
fs.mkdirSync(outputDir, { recursive: true });
const output = path.join(outputDir, code + "-pack.json");
const pack = {
  corpusId: "hoqooqyar-" + code,
  schemaVersion: "1.0.0",
  jurisdiction: code.toUpperCase(),
  generatedAt: new Date().toISOString(),
  upstream: "https://github.com/LawCodex/" + code,
  coverage: { scannedMarkdownFiles: files.length, importedDocuments: docs.length, limit, complete: false },
  documents: docs
};
fs.writeFileSync(output, JSON.stringify(pack, null, 2) + "\n", "utf8");
console.log("Created " + output + " with " + docs.length + " documents.");
console.log("All records are partially verified; commercial reuse remains blocked pending rights review.");
