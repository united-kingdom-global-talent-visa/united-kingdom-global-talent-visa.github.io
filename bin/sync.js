#!/usr/bin/env node
// Vendor everything this site builds from into the site project itself, so the
// project stays buildable on its own once it is pushed to its own repository.
//
//   1. The research Markdown in the parent folder -> content/
//   2. Lily Design System reference themes        -> static/assets/themes/
//
// Runs before every `pnpm dev` and `pnpm build`. When the parent research
// repository is not there (for example in GitHub Actions, where only this
// site is checked out), step 1 is skipped and the committed content/ is used.
//
// Environment:
//   CONTENT_SOURCE=/path   read the Markdown from this folder instead
//   SYNC_CONTENT=0         skip step 1 and build from content/ as it is

import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(process.env.CONTENT_SOURCE ?? join(site, '..'));
const content = join(site, 'content');

/** Folders never read for content. */
const SKIP = new Set(['node_modules', 'build', 'content']);

function fail(message) {
  console.error(`sync: ${message}`);
  process.exit(1);
}

// 1. Research Markdown --------------------------------------------------------

/**
 * The research pages: the top-level README.md, then in every folder its
 * index.md (or, failing that, a README.md that is a real file — most
 * folder READMEs are symlinks to index.md and would duplicate it).
 */
function collect(root) {
  const found = [];
  const walk = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    const names = new Set(entries.map((entry) => entry.name));
    if (dir === root) {
      if (names.has('README.md')) found.push('README.md');
    } else if (names.has('index.md') && lstatSync(join(dir, 'index.md')).isFile()) {
      found.push(relative(root, join(dir, 'index.md')));
    } else if (names.has('README.md') && lstatSync(join(dir, 'README.md')).isFile()) {
      found.push(relative(root, join(dir, 'README.md')));
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue; // symlinked folders are not followed
      if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
      const path = join(dir, entry.name);
      if (path === site) continue; // this site's own folder
      walk(path);
    }
  };
  walk(root);
  return found.map((path) => path.split(sep).join('/'));
}

const isResearchRepo = existsSync(join(source, 'README.md')) && source !== site;

if (process.env.SYNC_CONTENT === '0') {
  console.log('sync: SYNC_CONTENT=0, building from content/ as it is');
} else if (!isResearchRepo) {
  if (!existsSync(content)) fail(`no research Markdown at ${source} and no content/ folder`);
  console.log(`sync: no research repository at ${source}; using the committed content/`);
} else {
  const files = collect(source);
  if (!files.includes('README.md')) fail(`no README.md in ${source}`);
  rmSync(content, { recursive: true, force: true });
  for (const path of files) {
    const to = join(content, path);
    mkdirSync(dirname(to), { recursive: true });
    cpSync(join(source, path), to);
  }
  console.log(`sync: ${files.length} Markdown pages from ${source} -> content/`);
}

// 2. Lily Design System reference themes ---------------------------------------
//
// ThemePicker loads a theme by URL at runtime, so the themes have to be served
// as static files. They come from the @lilydesignsystem/themes npm package.
// Each line in bin/lily-themes.txt is a theme slug, e.g. "dracula" -> dist/dracula.css.

const themes = join(site, 'node_modules', '@lilydesignsystem', 'themes', 'dist');
if (!existsSync(themes)) fail('@lilydesignsystem/themes is not installed; run pnpm install');
const target = join(site, 'static', 'assets', 'themes');
mkdirSync(target, { recursive: true });
const slugs = readFileSync(join(site, 'bin', 'lily-themes.txt'), 'utf8').split(/\s+/).filter(Boolean);
for (const slug of slugs) {
  const from = join(themes, `${slug}.css`);
  if (!existsSync(from)) fail(`missing Lily theme: ${slug}`);
  cpSync(from, join(target, `${slug}.css`));
}
console.log(`sync: ${slugs.length} Lily themes -> static/assets/themes/`);
