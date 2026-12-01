import fs from 'node:fs';

const schema = JSON.parse(fs.readFileSync('legal-monitoring/schemas/legal-document.schema.json', 'utf8'));
const taxonomy = JSON.parse(fs.readFileSync('legal-monitoring/taxonomy/iranian-legal-document-types.json', 'utf8'));
const seed = JSON.parse(fs.readFileSync('civil_code_tranche_01.json', 'utf8'));
const app = fs.readFileSync('app.js', 'utf8');

const requiredTypes = ['law','experimental_law','annual_budget_law','development_plan_law','regulation','resolution','circular','directive','unified_procedure_ruling','administrative_court_general_board_ruling','advisory_opinion','treaty','municipal_rule','professional_rule','other'];
const schemaTypes = schema.properties.documentType.enum;
for (const type of requiredTypes) {
  if (!schemaTypes.includes(type) || !taxonomy.documentTypes.some(([id]) => id === type)) {
    throw new Error('Missing legal document type: ' + type);
  }
}
for (const key of ['adoptionDate','promulgationDate','publicationDate','effectiveFrom','effectiveTo','legalStatus','validity','verification','sources','provisions','relations','versions']) {
  if (!schema.properties[key]) throw new Error('Missing schema field: ' + key);
}
if (!Array.isArray(seed.documents) || !seed.documents.length) throw new Error('Seed legal document bundle is empty');
if (!app.includes('function norm(d){') || !app.includes('function warnings(d){')) throw new Error('App normalization/validation functions missing');
if (!schema.properties.verificationEvents) throw new Error('Missing verification event schema');
if (!app.includes('indexedDB.open(DB,3)')) throw new Error('IndexedDB v3 migration is missing');
for (const store of ['provisions','versions','relations','sources','verificationEvents']) {
  if (!app.includes("'" + store + "'")) throw new Error('Missing normalized IndexedDB store: ' + store);
}
for (const fn of ['backfillNormalizedData','replaceNormalizedRecord','hydrateDocuments','deleteDocumentCascade']) {
  if (!app.includes('function ' + fn + '(') && !app.includes('async function ' + fn + '(')) throw new Error('Missing storage migration function: ' + fn);
}
if (!app.includes("format:'hoquqyar-backup-v3',schemaVersion:3")) throw new Error('Version 3 backup export is missing');
if (!app.includes("p?.format==='hoquqyar-backup-v2'||p?.format==='hoquqyar-backup-v3'")) throw new Error('Backward-compatible backup import is missing');
if (!app.includes("previousEvents=(await all('verificationEvents')).filter(x=>x.documentId===d.id)")) throw new Error('Verification history preservation is missing');
console.log('Hoqooqyar validation passed: legal schema, taxonomy, seed, IndexedDB v2 stores, migration, backup and app structure.');
