import { error } from '@sveltejs/kit';
import { getPage, getPagePaths } from '#lib/server/content.js';
import { normalizeSlug } from '#lib/types.js';

// One prerendered page per folder with an index.md in content/.
export function entries() {
  return getPagePaths().map((slug) => ({ slug }));
}

export function load({ params }) {
  const page = getPage(normalizeSlug(params.slug));
  if (!page) error(404, 'Not found');
  return { page };
}
