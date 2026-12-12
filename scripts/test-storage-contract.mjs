import fs from 'node:fs';

const app = fs.readFileSync('app.js', 'utf8');
const schema = JSON.parse(fs.readFileSync('legal-monitoring/schemas/legal-document.schema.json', 'utf8'));

const checks = [
  ['IndexedDB schema version 3', app.includes("indexedDB.open(DB,3)")],
  ['verification events are preserved during normalized replacement', app.includes("previousEvents=(await all('verificationEvents')).filter(x=>x.documentId===d.id)") && app.includes("const mergedEvents=")],
  ['structured backup export is v3', app.includes("format:'hoquqyar-backup-v3',schemaVersion:3")],
  ['v2 structured backups remain importable', app.includes("p.format==='hoquqyar-backup-v2'||p.format==='hoquqyar-backup-v3'")],
  ['normalized backup payload is restored', app.includes("const normalized=p?.normalized&&typeof p.normalized==='object'?p.normalized:{}") && app.includes("normalized[s]")],
  ['verification event schema remains append-only by description', schema.properties.verificationEvents?.description?.includes('Append-only')],
  ['all normalized stores remain declared', ['provisions','versions','relations','sources','verificationEvents'].every(s => app.includes("'" + s + "'"))]
];

for (const [label, ok] of checks) {
  if (!ok) throw new Error('Storage contract failed: ' + label);
}
console.log('Storage contract tests passed:', checks.map(([label]) => label).join(' | '));
