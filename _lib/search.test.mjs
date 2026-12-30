// What search engines and feed readers get, as the SEO audit of 2026-10-11
// asked (Repoet's docs/reviews/2026-10-11-seo-audit/audit.md, T1–T17). Two
// throwaway builds (testSite.mjs):
//
// - `site`: a project site, as GitHub's configure-pages gives it
//   (SITE_URL https://ada.github.io/blog, PATH_PREFIX /blog), in English,
//   with an author, a menu (an About page, a TIL list at /til/) and 51 posts
//   on the home page, so it has a page 2;
// - `lt`: a Lithuanian blog on its own domain, with no author and no
//   favicon.png.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { testSite } from './testSite.mjs';

const SITE = 'https://ada.github.io/blog';
const LT = 'https://rasau.example';
let site, lt;

/**
 * The copy without the posts the blog already holds (Repoet's contract test
 * adds its own before running these): dates here are counted exactly.
 */
function withoutPosts(s) {
  for (const name of readdirSync(join(s.dir, 'posts'))) if (name !== 'posts.11tydata.js') s.remove(`posts/${name}`);
  return s;
}

const post = (s, dir, front, body) =>
  s.write(`posts/${dir}/index.md`, ['---', ...front, '---', body, ''].join('\n'));

/** The header of a PNG this size: enough for its dimensions to be read. */
function png(width, height) {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  b.writeUInt8(8, 24);
  b.writeUInt8(2, 25);
  return b;
}

/** Every JSON-LD block of a page, parsed. */
const jsonld = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const meta = (html, key) => new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)">`).exec(html)?.[1];
const canonical = (html) => /<link rel="canonical" href="([^"]+)">/.exec(html)?.[1];
const titleOf = (html) => /<title>([^<]*)<\/title>/.exec(html)?.[1];
/** The sitemap's entries: address → lastmod ('' when it has none). */
const sitemap = (xml) =>
  new Map([...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)].map((m) => [m[1], m[2] ?? '']));

before(async () => {
  site = withoutPosts(testSite());
  site.write('blog.json', JSON.stringify({
    title: 'Ada Writes',
    description: 'Notes from a workshop',
    language: 'en',
    author: 'Ada Example',
    menu: [
      { label: 'About', tag: 'about', home: false },
      { label: 'TIL', tag: 'til', path: '/til/' },
    ],
  }, null, 2));
  for (let i = 1; i <= 46; i++) {
    const n = String(i).padStart(2, '0');
    const day = new Date(Date.UTC(2025, 0, i)).toISOString().slice(0, 10);
    post(site, `2025/01/aa0000${n}-p${n}`, [`id: p${n}`, `title: Post ${n}`, `slug: p${n}`, `date: ${day}T10:00:00Z`], `Body number ${n} of many.`);
  }
  post(site, '2026/01/bb000001-about', ['id: about', 'title: About me', 'slug: about', 'date: 2025-06-01T10:00:00Z', 'tags: [about]'], 'I am Ada and I make things.');
  post(site, '2026/01/bb000002-til-one', ['id: til-1', 'title: TIL one', 'slug: til-one', 'date: 2026-01-10T10:00:00Z', 'tags: [til]'], 'Learned one thing today.');
  post(site, '2026/01/bb000003-til-two', ['id: til-2', 'title: TIL two', 'slug: til-two', 'date: 2026-01-20T10:00:00Z', 'tags: [til]'], 'Learned another thing today.');
  // A cover and an edit date; a body image too small for a card before a
  // big one; a guest's post; a hidden post; a post with a bad `updated:`.
  site.write('posts/2026/02/cc000001-cover/cover.png', png(1200, 630));
  site.write('posts/2026/02/cc000001-cover/inline.png', png(800, 600));
  post(site, '2026/02/cc000001-cover', [
    'id: cover', 'title: A post with a cover', 'slug: cover', 'date: 2026-02-01T08:00:00Z',
    'updated: 2026-03-05T09:30:00Z', 'image: cover.png', 'imageAlt: A workbench',
  ], 'A post about the workbench and what it holds.\n\n![Inline](inline.png)');
  site.write('posts/2026/02/cc000002-icon/badge.png', png(88, 31));
  site.write('posts/2026/02/cc000002-icon/photo.png', png(1600, 1200));
  post(site, '2026/02/cc000002-icon', ['id: icon', 'title: Badge first', 'slug: badge', 'date: 2026-02-02T08:00:00Z'],
    'Built with a badge ![CI](badge.png) on it.\n\n![The bench at dusk](photo.png)');
  post(site, '2026/02/cc000003-guest', ['id: guest', 'title: A guest post', 'slug: guest', 'author: Grace', 'date: 2026-02-03T08:00:00Z'], 'Grace writes about compilers today.');
  post(site, '2026/02/cc000004-hidden', ['id: hidden', 'title: Hidden', 'slug: hidden', 'noindex: true', 'date: 2026-02-04T08:00:00Z'], 'Not for search engines.');
  post(site, '2026/02/cc000005-bad', ['id: bad', 'title: Bad updated', 'slug: bad', 'updated: someday', 'date: 2026-02-05T08:00:00Z'], 'The edit date is not a date at all.');
  await site.build({ SITE_URL: SITE, PATH_PREFIX: '/blog' });

  lt = withoutPosts(testSite());
  lt.write('blog.json', JSON.stringify({ title: 'Rašau', description: '', language: 'lt', author: '' }, null, 2));
  lt.remove('favicon.png');
  for (let i = 1; i <= 51; i++) {
    const n = String(i).padStart(2, '0');
    const day = new Date(Date.UTC(2026, 0, i)).toISOString().slice(0, 10);
    post(lt, `2026/01/dd0000${n}-q${n}`, [`id: q${n}`, `title: Įrašas ${n}`, `slug: q${n}`, `date: ${day}T10:00:00Z`, 'tags: [mintys]'], `Tekstas numeris ${n}, ilgesnis sakinys.`);
  }
  await lt.build({ SITE_URL: LT, PATH_PREFIX: '/' });
});

after(() => {
  site?.dispose();
  lt?.dispose();
});

// ——— T1: the feed ———

test('on a project site the feed links to the blog once prefixed, and keeps the id it always had', () => {
  const feed = site.read('feed.xml');
  assert.match(feed, /<link href="https:\/\/ada\.github\.io\/blog\/" \/>/);
  assert.doesNotMatch(feed, /<link href="[^"]*\/blog\/blog\//, 'the link to the blog is never doubled');
  // The id is wrong-looking but must never change (RFC 4287): subscribers
  // would see the whole blog as new.
  assert.match(feed, /<id>https:\/\/ada\.github\.io\/blog\/blog\/<\/id>/);
  assert.match(feed, /<link href="https:\/\/ada\.github\.io\/blog\/feed\.xml" rel="self" \/>/);
  assert.match(feed, /<id>https:\/\/ada\.github\.io\/blog\/cover\/<\/id>/, 'entry ids are the posts’ addresses, as before');
});

// ——— T9: published and updated ———

test('a feed entry was published at its date, and updated only when the writer says so', () => {
  const feed = site.read('feed.xml');
  const entry = (slug) => new RegExp(`<entry>(?:(?!</entry>)[\\s\\S])*?/${slug}/</id>[\\s\\S]*?</entry>`).exec(feed)?.[0] ?? '';
  assert.match(entry('cover'), /<published>2026-02-01T08:00:00Z<\/published>\s*<updated>2026-03-05T09:30:00Z<\/updated>/);
  assert.match(entry('guest'), /<published>2026-02-03T08:00:00Z<\/published>\s*<updated>2026-02-03T08:00:00Z<\/updated>/);
  assert.match(entry('bad'), /<updated>2026-02-05T08:00:00Z<\/updated>/, 'an `updated:` that is no date is left out');
  assert.match(feed, /<feed[^>]*>[\s\S]*?<updated>2026-03-05T09:30:00Z<\/updated>/, 'the feed changed when its latest entry did');
});

// ——— T3: the favicon ———

test('a PNG favicon, the size it is, is linked before the SVG; without the file, only the SVG', () => {
  const home = site.read('index.html');
  assert.ok(site.has('favicon.png'));
  assert.match(home, /<link rel="icon" href="\/blog\/favicon\.png" type="image\/png" sizes="192x192">\s*<link rel="icon" href="\/blog\/favicon\.svg" type="image\/svg\+xml">/);
  assert.doesNotMatch(lt.read('index.html'), /favicon\.png/);
  assert.match(lt.read('index.html'), /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/);
});

// ——— T4, T11: canonicals of tag pages; /tags/ linked ———

test('a menu list’s tag page names the list as its canonical; a menu page’s tag page names the page', () => {
  const tilTag = site.read('tags/til/index.html');
  assert.equal(canonical(tilTag), `${SITE}/til/`);
  assert.equal(meta(tilTag, 'og:url'), `${SITE}/til/`);
  assert.equal(canonical(site.read('til/index.html')), `${SITE}/til/`);
  assert.equal(canonical(site.read('tags/about/index.html')), `${SITE}/about/`);
  assert.equal(canonical(lt.read('tags/mintys/index.html')), `${LT}/tags/mintys/`, 'any other tag page is its own');
  assert.match(site.read('tags/til/index.html'), /<a href="\/blog\/tags\/">All tags<\/a>/);
});

// ——— T15: the 404 page ———

test('the 404 page names no canonical and no og:url; it has no address of its own', () => {
  const page = site.read('404.html');
  assert.equal(canonical(page), undefined);
  assert.equal(meta(page, 'og:url'), undefined);
  assert.match(page, /<meta name="robots" content="noindex">/);
});

// ——— T6, T7: structured data ———

test('a post’s BlogPosting has its own picture, its edit date and its author’s page', () => {
  const [ld] = jsonld(site.read('cover/index.html'));
  assert.equal(ld['@type'], 'BlogPosting');
  assert.equal(ld.image, `${SITE}/cover/cover.png`);
  assert.equal(ld.datePublished, '2026-02-01T08:00:00.000Z');
  assert.equal(ld.dateModified, '2026-03-05T09:30:00.000Z');
  assert.deepEqual(ld.author, { '@type': 'Person', name: 'Ada Example', url: `${SITE}/about/` });
});

test('no dateModified is invented, and no image without a picture of the post’s own', () => {
  const [ld] = jsonld(site.read('p01/index.html'));
  assert.equal(ld.dateModified, undefined);
  assert.equal(ld.image, undefined);
  assert.equal(jsonld(site.read('bad/index.html'))[0].dateModified, undefined);
});

test('a guest is the author, linking nowhere; with no author at all, none is named', () => {
  assert.deepEqual(jsonld(site.read('guest/index.html'))[0].author, { '@type': 'Person', name: 'Grace' });
  const [post] = jsonld(lt.read('q01/index.html'));
  assert.equal(post.author, undefined, 'never a Person named after the blog');
  const [home] = jsonld(lt.read('index.html'));
  assert.equal(home['@type'], 'WebSite');
  assert.equal(home.author, undefined);
  assert.doesNotMatch(lt.read('q01/index.html'), /<meta name="author"/);
  assert.match(lt.read('feed.xml'), /<author>\s*<name>Rašau<\/name>/, 'the feed must name one: the blog');
});

test('the home page’s WebSite names the blog’s author with the same About page', () => {
  const [home] = jsonld(site.read('index.html'));
  assert.deepEqual(home.author, { '@type': 'Person', name: 'Ada Example', url: `${SITE}/about/` });
});

// ——— T14: page 2 ———

test('page 2 is described as older posts and carries no WebSite block', () => {
  const page2 = site.read('page/2/index.html');
  assert.equal(meta(page2, 'description'), 'Older posts, page 2');
  assert.deepEqual(jsonld(page2), []);
  assert.equal(jsonld(site.read('index.html'))[0]['@type'], 'WebSite');
});

// ——— T8: the sitemap ———

test('the sitemap dates each page by what it says: updated, else its date; home and menu lists included; noindex left out', () => {
  const urls = sitemap(site.read('sitemap.xml'));
  assert.equal(urls.get(`${SITE}/`), '2026-02-05T08:00:00.000Z', 'home: its newest post');
  assert.equal(urls.get(`${SITE}/til/`), '2026-01-20T10:00:00.000Z', 'a menu list: its newest post');
  assert.equal(urls.get(`${SITE}/cover/`), '2026-03-05T09:30:00.000Z');
  assert.equal(urls.get(`${SITE}/guest/`), '2026-02-03T08:00:00.000Z');
  assert.equal(urls.get(`${SITE}/about/`), '2025-06-01T10:00:00.000Z');
  assert.equal(urls.has(`${SITE}/hidden/`), false);
  assert.equal(urls.has(`${SITE}/tags/til/`), false, 'tag pages stay out');
});

// ——— T16: the share image ———

test('a share image says its size, and a picture too small for a card is passed over', () => {
  const cover = site.read('cover/index.html');
  assert.equal(meta(cover, 'og:image'), `${SITE}/cover/cover.png`);
  assert.equal(meta(cover, 'og:image:width'), '1200');
  assert.equal(meta(cover, 'og:image:height'), '630');
  assert.equal(meta(cover, 'og:image:alt'), 'A workbench');
  const badge = site.read('badge/index.html');
  assert.equal(meta(badge, 'og:image'), `${SITE}/badge/photo.png`);
  assert.equal(meta(badge, 'og:image:alt'), 'The bench at dusk');
  assert.equal(jsonld(badge)[0].image, `${SITE}/badge/photo.png`);
});

// ——— T12: the first image ———

test('only a post’s first image is fetched first', () => {
  const cover = site.read('cover/index.html');
  assert.match(cover, /<img src="inline.png" alt="Inline" fetchpriority="high"/);
  const badge = site.read('badge/index.html');
  assert.equal((badge.match(/fetchpriority="high"/g) ?? []).length, 1);
  assert.match(badge, /<img src="photo.png" alt="The bench at dusk" loading="lazy"/);
});

// ——— T10: the blog's language ———

test('a Lithuanian blog’s own words are Lithuanian, and its share cards say so', () => {
  const home = lt.read('index.html');
  assert.equal(meta(home, 'og:locale'), 'lt_LT');
  assert.match(home, /<span>1 puslapis iš 2<\/span>\s*<a class="older" href="\/page\/2\/" rel="next">Senesni įrašai ›<\/a>/);
  assert.match(home, /<nav class="pages" aria-label="Puslapiai">/);
  const page2 = lt.read('page/2/index.html');
  assert.equal(titleOf(page2), '2 puslapis · Rašau');
  assert.equal(meta(page2, 'description'), 'Senesni įrašai, 2 puslapis');
  assert.match(page2, /‹ Naujesni įrašai/);
  assert.equal(titleOf(lt.read('tags/mintys/index.html')), 'Žyma: mintys · Rašau');
  assert.match(lt.read('tags/mintys/index.html'), /<a href="\/">‹ Visi įrašai<\/a> · <a href="\/tags\/">Visos žymos<\/a>/);
  assert.equal(titleOf(lt.read('tags/index.html')), 'Žymos · Rašau');
  const notFound = lt.read('404.html');
  assert.equal(titleOf(notFound), 'Nerasta · Rašau');
  assert.match(notFound, /<h1>Čia puslapio nėra\.<\/h1>/);
  assert.equal(meta(site.read('index.html'), 'og:locale'), 'en_US');
});
