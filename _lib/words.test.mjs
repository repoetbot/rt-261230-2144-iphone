// The template's own words in the blog's language (_lib/words.js; SEO audit
// T10, 2026-10-11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homeLabel } from './menu.js';
import { ogLocale, WORDS, wordsFor } from './words.js';

test('every language says every word English says, and fills in the same values', () => {
  for (const [language, table] of Object.entries(WORDS)) {
    assert.deepEqual(Object.keys(table).sort(), Object.keys(WORDS.en).sort(), language);
    for (const [key, text] of Object.entries(table)) {
      assert.deepEqual(text.match(/\{\w+\}/g)?.sort() ?? [], WORDS.en[key].match(/\{\w+\}/g)?.sort() ?? [], `${language} ${key}`);
    }
  }
});

test('a blog’s language picks its table, whatever the spelling; any other reads English', () => {
  assert.equal(wordsFor('lt')('page', { n: 2 }), '2 puslapis');
  assert.equal(wordsFor('lt-LT')('tagged', { name: 'go' }), 'Žyma: go');
  assert.equal(wordsFor('LT')('olderPosts'), 'Senesni įrašai ›');
  assert.equal(wordsFor('fr')('pageOf', { n: 1, of: 3 }), 'Page 1 of 3');
  assert.equal(wordsFor(undefined)('noPosts'), 'No posts yet.');
});

test('the menu’s way home is in the blog’s language', () => {
  const sections = [{ slug: 'til', label: 'TIL', url: '/til/', home: true }];
  assert.equal(homeLabel(sections, wordsFor('lt')), 'Visi');
  assert.equal(homeLabel([{ ...sections[0], home: false }], wordsFor('lt')), 'Pradžia');
});

test('og:locale is the language with its most likely territory, or none', () => {
  assert.equal(ogLocale('lt'), 'lt_LT');
  assert.equal(ogLocale('en'), 'en_US');
  assert.equal(ogLocale('en-GB'), 'en_GB');
  assert.equal(ogLocale('not a language!'), '');
  assert.equal(ogLocale(''), '');
});
