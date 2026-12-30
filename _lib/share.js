// The picture a page shares with (og:image) and gives search (the post's
// JSON-LD `image`), chosen once for both:
//
// 1. the post's frontmatter `image:`, as given, described by `imageAlt:`;
// 2. else the post's first image that is at least 200 by 200 pixels, or
//    whose size cannot be read (an address on another site), with its own
//    alt. A smaller one (an icon, a badge) made a broken-looking large card:
//    Facebook's minimum is 200 by 200 (SEO audit T16, 2026-10-11);
// 3. else blog.json's `socialImage`, the blog's card. It is the page's
//    picture for a share card only, never the post's `image` for search,
//    which asks for "images that are relevant to the article, rather than
//    logos" (Google's Article structured data, audit T6).
//
// No picture at all is no og:image: a text card is honest, a broken image
// address is not. Its size (og:image:width/height) is given when the file's
// size is known.
//
// Pure, so it can be tested without a build: the caller says how big an
// image file is (`sizeOf`, as _lib/media.js has it).

const IMG = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const MIN = 200;

function attr(tag, name) {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag);
  return m ? (m[2] ?? m[3] ?? m[4] ?? '') : '';
}

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

/**
 * @param {{ image?: string, imageAlt?: string, content?: string, socialImage?: string,
 *   sizeOf?: (src: string) => { width: number, height: number } | null }} page
 * @returns {{ src: string, alt: string, width: number | null, height: number | null, ofPost: boolean } | null}
 *   `src` as the page gives it (relative to the page, or a root path);
 *   `ofPost`: the post's own picture, not the blog's card.
 */
export function shareImage({ image, imageAlt, content, socialImage, sizeOf = () => null }) {
  const sized = (src, alt, ofPost) => {
    const size = sizeOf(decode(src));
    return { src, alt: alt ?? '', width: size?.width ?? null, height: size?.height ?? null, ofPost };
  };
  if (typeof image === 'string' && image.trim()) return sized(image.trim(), imageAlt, true);
  for (const tag of String(content ?? '').match(IMG) ?? []) {
    const src = attr(tag, 'src');
    if (!src) continue;
    const picked = sized(src, decode(attr(tag, 'alt')), true);
    if (picked.width === null || (picked.width >= MIN && picked.height >= MIN)) return picked;
  }
  if (typeof socialImage === 'string' && socialImage.trim()) return sized(socialImage.trim(), '', false);
  return null;
}
