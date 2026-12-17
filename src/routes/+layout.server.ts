import { getNav } from '#lib/server/content.js';

export function load() {
  return { nav: getNav() };
}
