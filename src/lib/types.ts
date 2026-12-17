// Shapes that cross from the build-time content loader into pages. Every
// field here is serialised into the prerendered HTML, so keep them small.

/** One entry in the section navigation tree. */
export type NavNode = { href: string; title: string; children: NavNode[] };

/** One breadcrumb; the current page has no href. */
export type Crumb = { href?: string; label: string };

/** A rendered research page. */
export type PageData = {
  /** Site path without slashes: '' for home. */
  path: string;
  /** Text of the page's first H1. */
  title: string;
  /** The GitHub-style id of that H1, so #links to it keep working. */
  titleId: string;
  description: string;
  /** Body HTML, without the first H1. */
  html: string;
  /** The level-2 headings, for the "On this page" list. */
  contents: { id: string; text: string }[];
  breadcrumbs: Crumb[];
  /** Pages one level below this one. */
  children: { href: string; title: string; description: string }[];
};

export type SearchEntry = { href: string; title: string; text: string };

/** Name of the site, used in every <title>. */
export const SITE_NAME = 'UK Global Talent visa research';

/** Where the site is published, for the sitemap and share links. */
export const SITE_ORIGIN = 'https://united-kingdom-global-talent-visa.github.io';

/** A rest parameter can keep the trailing slash; content lookups need the bare path. */
export function normalizeSlug(slug: string): string {
  return slug.replace(/^\/+|\/+$/g, '');
}
