import { getSearchIndex } from '#lib/server/content.js';
import { SITE_NAME } from '#lib/types.js';

export function load() {
  return {
    // Read by the root layout for SharePicker's title.
    title: `Search — ${SITE_NAME}`,
    entries: getSearchIndex()
  };
}
