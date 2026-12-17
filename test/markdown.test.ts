import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../src/lib/server/markdown.ts';

test('headings get GitHub-style ids', () => {
  const { headings, title } = renderMarkdown('# Title\n\n## Open questions & gaps\n\n## What’s in this repository?\n\n## Costs\n\n## Costs\n');
  assert.equal(title, 'Title');
  assert.deepEqual(
    headings.map((heading) => heading.id),
    ['title', 'open-questions--gaps', 'whats-in-this-repository', 'costs', 'costs-1']
  );
});

test('links pass through the resolver; null keeps the text only', () => {
  const { html } = renderMarkdown('[a](../x/index.md#y) [b](missing/index.md)', {
    resolveLink: (href) => (href.startsWith('../x/') ? '/x/#y' : null)
  });
  assert.match(html, /<a href="\/x\/#y">a<\/a>/);
  assert.match(html, /<span class="unresolved-link">b<\/span>/);
});

test('tables scroll inside a labelled, focusable region', () => {
  const { html } = renderMarkdown('## Fees\n\n| A | B |\n|---|---|\n| 1 | 2 |\n');
  assert.match(html, /<div class="table-scroll" role="region" aria-label="Table: Fees" tabindex="0">\n<table>/);
});

test('task lists, blockquotes and emoji shortcodes', () => {
  const { html } = renderMarkdown('- [x] done\n- [ ] todo\n\n> quoted :warning:\n');
  assert.match(html, /<input checked="" disabled="" type="checkbox">/);
  assert.match(html, /<blockquote>/);
  assert.match(html, /role="img" aria-label="warning">⚠️<\/span>/);
});

test('description is the first paragraph as plain text', () => {
  const { description } = renderMarkdown('# T\n\nSome **bold** and [a link](x.md).\n\nMore.');
  assert.equal(description, 'Some bold and a link.');
});
