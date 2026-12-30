// The template's own words (the furniture around your posts: "Tags", "Page 2",
// "Older posts ›"…) in the blog's language, blog.json `language`. Google
// reads a page's language from its visible words, not from <html lang>, and
// asks for one language per page, content and navigation alike: a
// Lithuanian blog titled "Tags · Rašau" in search results was half English
// (SEO audit T10, 2026-10-11).
//
// English is the fallback, for a language this table does not have and for
// a word one of its languages lacks. Add a language by adding its table:
// the keys are English's. `{n}`, `{of}` and `{name}` are filled in.
//
// Also: the page's Open Graph locale (og:locale, "lt_LT"), from the same
// `language`.
//
// Pure, so it can be tested without a build.

export const WORDS = {
  en: {
    tags: 'Tags',
    tagged: 'Tagged {name}',
    allTags: 'All tags',
    page: 'Page {n}',
    pageOf: 'Page {n} of {of}',
    olderPostsPage: 'Older posts, page {n}',
    olderPosts: 'Older posts ›',
    newerPosts: '‹ Newer posts',
    allPosts: '‹ All posts',
    noPosts: 'No posts yet.',
    noTags: 'No tags yet.',
    notFound: 'Not found',
    notFoundHeading: 'There’s no page here.',
    notFoundText: 'The address may have changed, or the post was removed.',
    menu: 'Menu',
    pages: 'Pages',
    all: 'All',
    home: 'Home',
  },
  lt: {
    tags: 'Žymos',
    tagged: 'Žyma: {name}',
    allTags: 'Visos žymos',
    page: '{n} puslapis',
    pageOf: '{n} puslapis iš {of}',
    olderPostsPage: 'Senesni įrašai, {n} puslapis',
    olderPosts: 'Senesni įrašai ›',
    newerPosts: '‹ Naujesni įrašai',
    allPosts: '‹ Visi įrašai',
    noPosts: 'Įrašų dar nėra.',
    noTags: 'Žymų dar nėra.',
    notFound: 'Nerasta',
    notFoundHeading: 'Čia puslapio nėra.',
    notFoundText: 'Adresas galėjo pasikeisti, arba įrašas buvo pašalintas.',
    menu: 'Meniu',
    pages: 'Puslapiai',
    all: 'Visi',
    home: 'Pradžia',
  },
};

/** The table's language for blog.json's `language`: "lt-LT" and "LT" read as "lt". */
function tableFor(language) {
  const base = String(language ?? '').trim().toLowerCase().split(/[-_]/)[0];
  return Object.hasOwn(WORDS, base) ? WORDS[base] : WORDS.en;
}

/**
 * A function from a word's key (and its values) to the word in `language`:
 * words('lt')('page', { n: 2 }) is "2 puslapis". An unknown key is itself,
 * so a typo shows on the page instead of an empty space.
 */
export function wordsFor(language) {
  const table = tableFor(language);
  return (key, values = {}) => {
    const text = table[key] ?? WORDS.en[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
  };
}

/**
 * og:locale for blog.json's `language`, "language_TERRITORY" as Open Graph
 * writes it: "lt" is "lt_LT", "en-GB" is "en_GB", "en" is "en_US". '' when
 * the value is no language, or names no territory even at its most likely.
 */
export function ogLocale(language) {
  try {
    const locale = new Intl.Locale(String(language ?? '').trim()).maximize();
    return locale.region && /^[a-z]{2,3}$/.test(locale.language) && /^[A-Z]{2}$/.test(locale.region)
      ? `${locale.language}_${locale.region}`
      : '';
  } catch {
    return '';
  }
}
