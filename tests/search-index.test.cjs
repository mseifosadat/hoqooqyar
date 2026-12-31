'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('legal-monitoring/search/search-index.js', 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox);
const Search = sandbox.window.HoqooqyarSearch;

const docs = [
  { id: 'civil', title: 'قانون مدنی', number: '۱۰', provisions: [{ number: '۱۰', text: 'قراردادها باید مطابق قانون باشند' }] },
  { id: 'contract', title: 'قانون قراردادها', text: 'مقررات مربوط به توافق' },
  { id: 'labor', title: 'قانون کار', text: 'قراردادهای کار تابع مقررات هستند' }
];

test('normalizes Arabic/Persian letters and both digit alphabets', () => {
  assert.equal(Search.normalize('كِتاب ١٠ و ۱۰'), 'کتاب 10 و 10');
});

test('indexes article labels with Persian digits for numeric retrieval', () => {
  const index = Search.build(docs);
  assert.ok(Search.query(index, 'ماده ۱۰').some(x => x.id === 'civil'));
  assert.ok(Search.query(index, 'ماده ١٠').some(x => x.id === 'civil'));
});

test('combines exact and prefix postings without dropping exact matches', () => {
  const index = Search.build(docs);
  const ids = Search.query(index, 'قرارداد').map(x => x.id);
  assert.ok(ids.includes('contract'));
  assert.ok(ids.includes('civil'));
  assert.ok(ids.includes('labor'));
});

test('requires every query token to match a candidate', () => {
  const index = Search.build(docs);
  assert.equal(Search.query(index, 'قرارداد بیگانه').length, 0);
});

test('ranks exact title matches above body-only matches', () => {
  const index = Search.build(docs);
  const results = Search.query(index, 'قانون قراردادها');
  assert.equal(results[0].id, 'contract');
});

test('boosts complete body phrases above documents with only scattered token matches', () => {
  const phraseDocs = [
    { id: 'scattered', title: 'قانون عمومی', text: 'قرارداد در این بخش آمده و واژه‌های دیگری میان آن هستند' },
    { id: 'phrase', title: 'سند مرتبط', text: 'شرایط قرارداد معتبر در متن این سند آمده است' }
  ];
  const results = Search.query(Search.build(phraseDocs), 'شرایط قرارداد معتبر');
  assert.equal(results[0].id, 'phrase');
});

test('empty and punctuation-only queries return all documents without errors', () => {
  const index = Search.build(docs);
  assert.equal(Search.query(index, '').length, docs.length);
  assert.equal(Search.query(index, '!!!').length, docs.length);
});

test('rejects documents without stable identifiers', () => {
  assert.throws(() => Search.build([{ title: 'سند بدون شناسه', text: 'متن' }]), /unique non-empty id/);
});

test('rejects duplicate identifiers instead of silently overwriting indexed records', () => {
  assert.throws(() => Search.build([{ id: 'same', title: 'اول', text: 'الف' }, { id: 'same', title: 'دوم', text: 'ب' }]), /unique non-empty id/);
});
