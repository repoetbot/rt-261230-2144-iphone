// The picture a page shares with and gives search (_lib/share.js; SEO audit
// T6, T16, 2026-10-11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareImage } from './share.js';

const sizes = { 'cover.png': { width: 1200, height: 630 }, 'badge.svg': { width: 88, height: 31 }, 'photo.jpg': { width: 2000, height: 1500 }, '/assets/card.png': { width: 1200, height: 630 } };
const sizeOf = (src) => sizes[src] ?? null;

test('frontmatter image wins, described by imageAlt only', () => {
  assert.deepEqual(shareImage({ image: 'cover.png', content: '<img src="photo.jpg" alt="A photo">', sizeOf }),
    { src: 'cover.png', alt: '', width: 1200, height: 630, ofPost: true });
});

test('else the first image big enough for a card, or of a size nobody can read', () => {
  const content = '<p><img src="badge.svg" alt="CI"></p><img src="photo.jpg" alt="The bench">';
  assert.deepEqual(shareImage({ content, sizeOf }), { src: 'photo.jpg', alt: 'The bench', width: 2000, height: 1500, ofPost: true });
  assert.deepEqual(shareImage({ content: '<img src="https://example.com/x.png" alt="Far">', sizeOf }),
    { src: 'https://example.com/x.png', alt: 'Far', width: null, height: null, ofPost: true });
});

test('else the blog’s card, which is not the post’s own; else nothing', () => {
  assert.deepEqual(shareImage({ content: '<img src="badge.svg">', socialImage: '/assets/card.png', sizeOf }),
    { src: '/assets/card.png', alt: '', width: 1200, height: 630, ofPost: false });
  assert.equal(shareImage({ content: '<p>Words.</p>', sizeOf }), null);
});
