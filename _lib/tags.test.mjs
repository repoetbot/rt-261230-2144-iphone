import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import slug from '@sindresorhus/slugify';
import { movedTags, oldTagSlug, tagSlug } from './tags.js';
import { testSite } from './testSite.mjs';

// Eleventy's slugify filter: this package, with this option.
const slugify = (text) => slug(text, { decamelize: false });

test('a tag whose letters all have a Latin spelling, or none has, keeps the address it always had', () => {
  const same = {
    C: 'c', c: 'c', 'Node.js': 'node-js', 'node js': 'node-js', café: 'cafe', cafe: 'cafe', Ölçü: 'oelcue', Мир: 'mir',
    '#blog': 'blog', 'a+b': 'a-b', 'travel#japan': 'travel-japan', '+1': '1', 'R&D': 'r-and-d', 'Go™': 'go', "don't": 'dont',
    旅: '旅', 旅行: '旅行', '旅❤️': '旅', '🙂': '', '❤️': '', 2026: '2026',
  };
  for (const [tag, at] of Object.entries(same)) {
    assert.equal(tagSlug(tag, slugify), at, tag);
    assert.equal(oldTagSlug(tag, slugify), at, `${tag}, before`);
  }
});

test('letters the old address dropped are in the new one', () => {
  const moved = {
    C言語: ['c', 'c言語'], 'C 言語': ['c', 'c言語'], Web開発: ['web', 'web開発'], 'Node.js入門': ['node-js', 'node-js入門'],
    日本2026: ['2026', '日本2026'], 中国2026: ['2026', '中国2026'], Cガ: ['c', 'cガ'], की: ['क', 'की'], का: ['क', 'का'],
  };
  for (const [tag, was] of Object.entries(moved)) {
    assert.deepEqual([oldTagSlug(tag, slugify), tagSlug(tag, slugify)], was, tag);
  }
});

test('a + or # that ends a word is said', () => {
  const said = {
    'C++': 'c-plus-plus', 'c++': 'c-plus-plus', 'C＋＋': 'c-plus-plus', 'C#': 'c-sharp', 'F#': 'f-sharp', 'Google+': 'google-plus',
    'C++17': 'c-plus-plus-17', 'C#入門': 'c-sharp入門', 'C#/F#': 'c-sharp-f-sharp',
  };
  for (const [tag, at] of Object.entries(said)) assert.equal(tagSlug(tag, slugify), at, tag);
});

test('an old address names every tag that was there', () => {
  assert.deepEqual(movedTags(['C++', 'c++', 'C言語', 'Go', '🙂', '旅'], slugify), [
    { url: '/tags/c/', tags: [{ name: 'C++', slug: 'c-plus-plus' }, { name: 'C言語', slug: 'c言語' }] },
  ]);
});

// The whole site, on a blog with every one of these tags, one post each.
const TAGS = ['C言語', 'C', 'c', 'C++', 'C#', '旅', '旅行', 'Node.js', 'node js', '🙂', 'café', 'cafe', 'Web開発', '日本2026', '中国2026', 'F#', 'F# '];
const PAGES = {
  c言語: ['C言語'], c: ['C', 'c'], 'c-plus-plus': ['C++'], 'c-sharp': ['C#'], 旅: ['旅'], 旅行: ['旅行'],
  'node-js': ['Node.js', 'node js'], cafe: ['café', 'cafe'], web開発: ['Web開発'], 日本2026: ['日本2026'],
  中国2026: ['中国2026'], 'f-sharp': ['F#', 'F# '],
};
const SITE = 'https://example.org/blog';
const at = (i) => `zztag-${i}`;
let site;

before(async () => {
  site = testSite();
  site.write('blog.json', JSON.stringify({
    title: 'Probe blog',
    menu: [{ label: 'C lang', tag: 'C' }, { label: '言語', tag: 'C言語' }, { label: 'Kuri', tag: 'cafe栗' }, { label: 'F', tag: 'f#', path: '/fsharp/' }],
  }));
  TAGS.forEach((tag, i) =>
    site.write(`posts/2026/08/${at(i)}/index.md`, `---\nid: ${at(i)}\ntitle: Post ${i}\nslug: ${at(i)}\ndate: 2026-08-${10 + i}\ntags: ['${tag}']\n---\nWords.\n`),
  );
  await site.build({ SITE_URL: SITE, PATH_PREFIX: '/blog/' });
});
after(() => site?.dispose());

test('each tag page holds its own tag’s posts and no other’s', () => {
  for (const [slug, tags] of Object.entries(PAGES)) {
    const list = /<ul class="posts">[\s\S]*?<\/ul>/.exec(site.read(`tags/${slug}/index.html`))[0];
    const listed = TAGS.filter((_, i) => list.includes(`href="/blog/${at(i)}/"`));
    assert.deepEqual(listed, tags, slug);
  }
});

test('a post, the list of tags and the menu link to the page the tag has', () => {
  const links = (html) => [...html.matchAll(/href="\/blog\/tags\/([^"/]+)\/"/g)].map((m) => decodeURIComponent(m[1]));
  for (const [slug, tags] of Object.entries(PAGES)) {
    if (slug === 'f-sharp') continue; // the menu's list, below
    for (const tag of tags) assert.ok(links(site.read(`${at(TAGS.indexOf(tag))}/index.html`)).includes(slug), tag);
    assert.ok(links(site.read('tags/index.html')).includes(slug), slug);
  }
  const nav = /<nav aria-label="Menu">([\s\S]*?)<\/nav>/.exec(site.read('index.html'))[1];
  assert.match(nav, /href="\/blog\/tags\/c\/">C lang</, 'several posts: the tag’s page');
  assert.match(nav, new RegExp(`href="/blog/${at(0)}/">言語<`), 'one post: the post itself');
  assert.match(nav, /href="\/blog\/fsharp\/">F</);
  assert.doesNotMatch(nav, /Kuri/, 'a tag with no posts is not another tag’s page');
});

test('an old address forwards to its tag, without JavaScript and out of search', () => {
  const page = site.read('tags/web/index.html');
  assert.match(page, /^<!doctype html>/);
  assert.match(page, /<meta http-equiv="refresh" content="0; url=\/blog\/tags\/web開発\/">/);
  assert.match(page, /<link rel="canonical" href="https:\/\/example\.org\/blog\/tags\/web開発\/">/);
  assert.match(page, /<meta name="robots" content="noindex">/);
  assert.match(page, /<a href="\/blog\/tags\/web開発\/">Web開発<\/a>/);
  assert.doesNotMatch(page, /<script/);
  assert.match(site.read('tags/f/index.html'), /url=\/blog\/fsharp\/"/, 'a menu list’s tag: to the list itself');
  assert.doesNotMatch(site.read('sitemap.xml'), /\/tags\//);
});

test('an old address several tags shared links to each and forwards to none', () => {
  const page = site.read('tags/2026/index.html');
  assert.match(page, /href="\/blog\/tags\/日本2026\/">日本2026</);
  assert.match(page, /href="\/blog\/tags\/中国2026\/">中国2026</);
  assert.doesNotMatch(page, /http-equiv="refresh"|canonical/);
});
