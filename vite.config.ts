import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// GitHub organisation pages site: served from the domain root, so there is
// no `paths.base`. Every page is prerendered; `404.html` is the fallback
// GitHub Pages serves for any URL with no file of its own.
export default defineConfig({
  plugins: [
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter({
        pages: 'build',
        assets: 'build',
        fallback: '404.html',
        strict: true
      }),

      prerender: {
        // The research is written by several authors at once and often links
        // to a heading on a sibling page. A stale #anchor should not break
        // the whole deploy, so a missing id is a warning, not an error.
        handleMissingId: 'warn',
        // Every page links to the search page and the sitemap; the crawler
        // starts from "/" and follows every internal link from there, but
        // list the routes that are only reachable from the header too.
        entries: ['*', '/search/', '/sitemap.xml']
      }
    })
  ]
});
