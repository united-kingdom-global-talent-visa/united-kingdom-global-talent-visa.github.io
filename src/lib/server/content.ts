// Reads the research Markdown in `content/` at build time.
//
// `bin/sync.js` copies the research repository's README.md and every folder's
// index.md into `content/` before each dev or build run, keeping the folder
// layout. A file's folder is its URL: `README.md` is the home page and
// `costs-and-timelines/index.md` is `/costs-and-timelines/`.
//
// Every page is prerendered, so this module only runs in Node during
// `vite build` and in the dev server. Pages receive rendered HTML.

import { readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { renderMarkdown } from './markdown';
import type { Heading } from './markdown';
import type { Crumb, NavNode, PageData, SearchEntry } from '#lib/types.js';

const CONTENT = join(process.cwd(), 'content');

/** Top-level sections, in reading order. Anything else follows alphabetically. */
const SECTION_ORDER = [
  'costs-and-timelines',
  'eligible-sectors',
  'endorsement-routes',
  'prizes',
  'skilled-worker-visa-then-global-talent-visa',
  'family-members',
  'citizen-paths',
  'refusals-and-reviews',
  'rule-changes',
  'living-in-the-uk'
];

type Page = {
  /** Site path without slashes: '' for home, 'a/b' for /a/b/. */
  path: string;
  /** Source file relative to content/, e.g. 'a/b/index.md'. */
  file: string;
  title: string;
  description: string;
  html: string;
  headings: Heading[];
  text: string;
};

export type BrokenLink = { file: string; href: string };

let cache: { pages: Map<string, Page>; broken: BrokenLink[] } | null = null;

function markdownFiles(): string[] {
  const found: string[] = [];
  const walk = (dir: string, prefix: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(dir, entry.name), rel);
      else if (/^(index|README)\.md$/.test(entry.name)) found.push(rel);
    }
  };
  walk(CONTENT, '');
  return found.sort();
}

/** 'README.md' -> '', 'a/b/index.md' -> 'a/b'. */
function fileToPath(file: string): string {
  const dir = posix.dirname(file);
  return dir === '.' ? '' : dir;
}

export function href(path: string): string {
  return path ? `/${path}/` : '/';
}

/** 'skilled-worker-visa' -> 'Skilled worker visa', for a page with no H1. */
function humanize(segment: string): string {
  const words = segment.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Turn a link written in the Markdown into a site URL.
 *
 * The Markdown is written to be read on GitHub, so it links to sibling pages
 * with relative paths such as `../costs-and-timelines/index.md#timelines`.
 * Those become `/costs-and-timelines/#timelines`. External links and
 * same-page anchors pass through. A relative link to anything that is not a
 * page on this site returns null and is published as plain text, so a page
 * that has not been written yet cannot break the build.
 */
function resolveLink(raw: string, fromFile: string, paths: Set<string>, broken: BrokenLink[]): string | null {
  const link = raw.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith('//') || link.startsWith('#')) return link;
  if (link.startsWith('/')) return link;

  const match = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(link);
  const target = match?.[1] ?? '';
  const hash = match?.[3] ?? '';
  if (!target) return link;

  const joined = posix.normalize(posix.join(posix.dirname(fromFile), decodeURI(target)));
  let path: string | null = null;
  if (!joined.startsWith('..')) {
    const base = posix.basename(joined);
    if (base === 'index.md' || base === 'README.md') path = fileToPath(joined);
    else if (!/\.[a-z0-9]+$/i.test(base)) path = joined === '.' ? '' : joined.replace(/\/+$/, '');
  }
  if (path !== null && paths.has(path)) return href(path) + hash;

  broken.push({ file: fromFile, href: link });
  return null;
}

function load() {
  if (cache) return cache;
  const files = markdownFiles();
  // A folder with both index.md and README.md (a real file, not a symlink —
  // bin/sync.js skips those) publishes index.md.
  const byPath = new Map<string, string>();
  for (const file of files) {
    const path = fileToPath(file);
    if (!byPath.has(path) || file.endsWith('/index.md')) byPath.set(path, file);
  }
  const paths = new Set(byPath.keys());
  const broken: BrokenLink[] = [];
  const pages = new Map<string, Page>();

  for (const [path, file] of byPath) {
    const markdown = readFileSync(join(CONTENT, file), 'utf8');
    const rendered = renderMarkdown(markdown, {
      resolveLink: (raw) => resolveLink(raw, file, paths, broken)
    });
    pages.set(path, {
      path,
      file,
      title: rendered.title ?? (path ? humanize(posix.basename(path)) : 'UK Global Talent visa'),
      description: rendered.description,
      html: rendered.html,
      headings: rendered.headings,
      text: rendered.text
    });
  }

  if (broken.length) {
    console.warn(`\ncontent: ${broken.length} link(s) to pages that do not exist; published as plain text:`);
    for (const link of broken) console.warn(`  content/${link.file}: ${link.href}`);
  }

  cache = { pages, broken };
  return cache;
}

export function getBrokenLinks(): BrokenLink[] {
  return load().broken;
}

/** Every page path except home, for prerendering the [...slug] route. */
export function getPagePaths(): string[] {
  return [...load().pages.keys()].filter((path) => path !== '');
}

function parentOf(path: string): string | null {
  if (path === '') return null;
  const dir = posix.dirname(path);
  return dir === '.' ? '' : dir;
}

function sortKey(path: string): [number, string] {
  const index = SECTION_ORDER.indexOf(path);
  return [index < 0 ? SECTION_ORDER.length : index, path];
}

function compare(a: Page, b: Page): number {
  const [ai, ap] = sortKey(a.path);
  const [bi, bp] = sortKey(b.path);
  if (ai !== bi) return ai - bi;
  // Within a section, "examples and advice" pages read best after the
  // substantive ones; otherwise alphabetical by title.
  const ax = /examples-and-advice$/.test(ap) ? 1 : 0;
  const bx = /examples-and-advice$/.test(bp) ? 1 : 0;
  return ax - bx || a.title.localeCompare(b.title);
}

/**
 * The nearest pages below a path. A folder with no page of its own (such as
 * `eligible-sectors/digital-technology/exceptional-talent/`) is skipped
 * through, so its pages still appear under the nearest page above it.
 */
function childrenOf(path: string): Page[] {
  const { pages } = load();
  const result: Page[] = [];
  for (const page of pages.values()) {
    if (page.path === path || page.path === '') continue;
    let parent = parentOf(page.path);
    while (parent !== null && !pages.has(parent)) parent = parentOf(parent);
    if (parent === path) result.push(page);
  }
  return result.sort(compare);
}

function navNode(page: Page): NavNode {
  return { href: href(page.path), title: page.title, children: childrenOf(page.path).map(navNode) };
}

/** The section tree for the site navigation: every page under home. */
export function getNav(): NavNode[] {
  return childrenOf('').map(navNode);
}

function breadcrumbs(path: string): Crumb[] {
  const { pages } = load();
  const trail: Crumb[] = [{ href: '/', label: 'Home' }];
  if (path === '') return [];
  const segments = path.split('/');
  for (let index = 1; index < segments.length; index += 1) {
    const prefix = segments.slice(0, index).join('/');
    const page = pages.get(prefix);
    // A folder with no page of its own has no URL to link to.
    if (page) trail.push({ href: href(prefix), label: page.title });
  }
  trail.push({ label: pages.get(path)?.title ?? humanize(segments.at(-1) ?? '') });
  return trail;
}

export function getPage(path: string): PageData | null {
  const page = load().pages.get(path);
  if (!page) return null;

  // The H1 is rendered by the page template, above the contents list, so
  // drop the Markdown's own first H1 from the body.
  const h1 = page.headings.find((heading) => heading.depth === 1);
  const html = h1 ? page.html.replace(/<h1 [^>]*>[\s\S]*?<\/h1>\n?/, '') : page.html;

  return {
    path: page.path,
    title: page.title,
    titleId: h1?.id ?? 'top',
    description: page.description.length > 200 ? `${page.description.slice(0, 197)}…` : page.description,
    html,
    contents: page.headings.filter((heading) => heading.depth === 2).map(({ id, text }) => ({ id, text })),
    breadcrumbs: breadcrumbs(page.path),
    children: childrenOf(page.path).map((child) => ({
      href: href(child.path),
      title: child.title,
      description: child.description.length > 160 ? `${child.description.slice(0, 157)}…` : child.description
    }))
  };
}

export function getSearchIndex(): SearchEntry[] {
  return [...load().pages.values()].sort(compare).map((page) => ({
    href: href(page.path),
    title: page.title,
    text: page.text
  }));
}
