// Where a tag's page is: /tags/<slug>/. Every link to a tag page (a post's
// tag line, the menu, the list of tags) asks tagSlug. A tag's address follows
// from the tag alone, never from the blog's other tags. Repoet's Settings
// compares tags with the same function (its app/src/core/menu.ts tagKey, held
// to this one by its contract test).
//
// - Case, accents, spaces and punctuation tell no two tags apart: "Go" and
//   "go", "café" and "cafe", "Node.js" and "node js" are each one tag.
// - Letters that cannot be spelled in Latin ones stay as they are: "C言語" is
//   c言語, not c, which is another tag's.
// - A + or # that ends a word is said: "C++" is c-plus-plus, "C#" c-sharp.
//   Before a word (#blog) or between two (a+b) it is punctuation.
//
// Pure, so it can be tested without a build.

const words = (text, word) => text.normalize('NFKC').toLowerCase().match(word)?.join('-') ?? '';

/** Signs that end a word: after a Latin letter or a digit, with no Latin letter next. Full-width ones too. */
const SIGNS = /[\p{Script=Latin}\p{Nd}][+#＋＃]+(?![+#＋＃\p{Script=Latin}])/gu;
const said = (signs) => signs.normalize('NFKC').replaceAll('+', ' plus ').replaceAll('#', ' sharp ');

/** A letter's own form, vowel signs included. Variation selectors (U+FE0F after an emoji) are no letters. */
const kept = (text) => words(text.replace(/\p{Variation_Selector}/gu, ''), /(?:[\p{L}\p{N}]\p{M}*)+/gu);

/**
 * A tag's slug, or '' for a tag with no letters or digits ("🙂"), which has no
 * page. `slugify` is Eleventy's; the letters it drops are kept.
 */
export function tagSlug(tag, slugify) {
  const text = String(tag).normalize().replace(SIGNS, said);
  if (!slugify(text)) return kept(text);
  let slug = '';
  let latin = '';
  for (const [piece] of text.matchAll(/[\p{L}\p{N}]\p{M}*|[^\p{L}\p{N}]/gu)) {
    if (/^(?![A-Za-z0-9])[\p{L}\p{N}]/u.test(piece) && !slugify(piece)) {
      slug += slugify(latin) + kept(piece);
      latin = '';
    } else latin += piece;
  }
  return slug + slugify(latin); // "Web開発" and "Web 開発" are one tag
}

/** The slug before 2026-12-23, when "C言語", "C++" and "C" were all c. */
export function oldTagSlug(tag, slugify) {
  return slugify(String(tag)) || words(String(tag), /[\p{L}\p{N}]+/gu);
}

/**
 * The addresses tags had before and have no more, each with the tags that
 * were there: tags-moved.njk forwards them, where nothing else is now.
 *
 * @param {unknown[]} tags the posts' tags
 * @returns {{ url: string, tags: { name: string, slug: string }[] }[]}
 */
export function movedTags(tags, slugify) {
  const moved = new Map();
  for (const name of new Set(tags.map(String))) {
    const [old, slug] = [oldTagSlug(name, slugify), tagSlug(name, slugify)];
    if (!old || old === slug) continue;
    if (!moved.has(old)) moved.set(old, []);
    if (!moved.get(old).some((t) => t.slug === slug)) moved.get(old).push({ name, slug });
  }
  return [...moved].map(([old, there]) => ({ url: `/tags/${old}/`, tags: there }));
}
