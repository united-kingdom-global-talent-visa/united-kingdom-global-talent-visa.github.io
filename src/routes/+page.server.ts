import { error } from '@sveltejs/kit';
import { getPage } from '#lib/server/content.js';

// The home page is the research repository's README.md.
export function load() {
  const page = getPage('');
  if (!page) error(404, 'No README.md in content/');
  return { page };
}
