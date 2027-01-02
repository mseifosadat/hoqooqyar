import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const corpusDir = path.resolve('legal-monitoring/corpus');
const files = fs.readdirSync(corpusDir)
  .filter(name => /^core-laws-tranche-.*\\.json$/.test(name))
  .map(name => path.join(corpusDir, name));
const generated = path.join(corpusDir, 'generated', 'core-laws.json');
if (fs.existsSync(generated)) files.push(generated);

const officialSourceTypes = new Set([
  'official_database',
  'official_gazette',
  'issuing_body',
  'court'
]);
let documents = 0;
let officiallyVerified = 0;

for (const file of files) {
  const bundle = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const document of bundle.documents ?? []) {
    documents++;
    const verification = document.verification ?? {};
    if (verification.level !== 'officially_verified') continue;
    officiallyVerified++;

    assert.ok(
      typeof verification.verifiedAt === 'string' && verification.verifiedAt.trim(),
      'Official verification requires verifiedAt: ' + document.id
    );
    assert.ok(
      Array.isArray(verification.sourcesChecked) && verification.sourcesChecked.length > 0,
      'Official verification requires sourcesChecked: ' + document.id
    );
    assert.ok(
      (document.sources ?? []).some(source =>
        officialSourceTypes.has(source.sourceType) &&
        typeof source.url === 'string' && source.url.trim()
      ),
      'Official verification requires a URL-backed official source: ' + document.id
    );
  }
}

assert.ok(documents > 0, 'No legal corpus documents were checked');
console.log(JSON.stringify({
  status: 'ok',
  corpusFiles: files.length,
  documentsChecked: documents,
  officiallyVerifiedDocuments: officiallyVerified,
  rule: 'officially_verified requires a timestamp, checked sources, and at least one URL-backed official source'
}, null, 2));
