// GitHub-flavoured Markdown to HTML, for the research pages.
//
// Runs only at build time (every page is prerendered). Kept free of SvelteKit
// and of this project's path aliases so `node --test` can load it directly.
//
// What it adds to marked's own GFM support (tables, task lists, strikethrough,
// autolinks):
//   - heading ids in GitHub's slug style, because pages link to #anchors
//   - :shortcode: emoji, as GitHub renders them
//   - tables wrapped in a focusable scroll region, for narrow screens
//   - every link passed through a resolver, so relative .md links become
//     site routes and links to pages that do not exist become plain text

import { Marked, Renderer } from 'marked';
import type { Tokens } from 'marked';
import GithubSlugger from 'github-slugger';
import { gemoji } from 'gemoji';

export type Heading = { id: string; text: string; depth: number };

export type Rendered = {
  /** The whole document as HTML. */
  html: string;
  /** Every heading, in document order. */
  headings: Heading[];
  /** Text of the first level-1 heading, or null when there is none. */
  title: string | null;
  /** Text of the first top-level paragraph, for the meta description. */
  description: string;
  /** The document as plain text, for search. */
  text: string;
};

export type RenderOptions = {
  /**
   * Map a link target as written in the Markdown to the href to publish.
   * Return null to drop the link and keep its text. Defaults to identity.
   */
  resolveLink?: (href: string) => string | null;
};

const EMOJI = new Map<string, string>();
for (const entry of gemoji) for (const name of entry.names) EMOJI.set(name, entry.emoji);

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' '
};

export function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Visible text of an HTML fragment, entities decoded. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<a class="heading-anchor"[^>]*>[^<]*<\/a>/g, '')
      // Block boundaries become spaces; inline tags vanish without one, so
      // "a <a>link</a>." stays "a link." rather than "a link ."
      .replace(/<\/?(?:p|div|li|ul|ol|h[1-6]|tr|td|th|table|thead|tbody|blockquote|pre|br|hr|input)\b[^>]*>/gi, ' ')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

type EmojiToken = { type: 'emoji'; raw: string; name: string; emoji: string };

export function renderMarkdown(markdown: string, options: RenderOptions = {}): Rendered {
  const resolveLink = options.resolveLink ?? ((href: string) => href);
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let lastHeading = '';

  const marked = new Marked({ gfm: true });
  marked.use({
    extensions: [
      {
        name: 'emoji',
        level: 'inline',
        start(src: string) {
          const index = src.search(/:[a-z0-9_+-]+:/);
          return index < 0 ? undefined : index;
        },
        tokenizer(src: string) {
          const match = /^:([a-z0-9_+-]+):/.exec(src);
          const emoji = match && EMOJI.get(match[1]);
          if (match && emoji) return { type: 'emoji', raw: match[0], name: match[1], emoji };
          return undefined;
        },
        renderer(token) {
          const { name, emoji } = token as unknown as EmojiToken;
          return `<span class="emoji" role="img" aria-label="${escapeHtml(name.replace(/_/g, ' '))}">${emoji}</span>`;
        }
      }
    ],
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        const text = htmlToText(inner);
        const id = slugger.slug(text);
        headings.push({ id, text, depth });
        lastHeading = text;
        return `<h${depth} id="${id}">${inner}<a class="heading-anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a></h${depth}>\n`;
      },

      link({ href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens);
        const target = resolveLink(href);
        if (target === null) return `<span class="unresolved-link">${inner}</span>`;
        const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
        return `<a href="${escapeHtml(target)}"${titleAttribute}>${inner}</a>`;
      },

      table(token: Tokens.Table) {
        const html = Renderer.prototype.table.call(this, token);
        const label = lastHeading ? `Table: ${lastHeading}` : 'Table';
        return `<div class="table-scroll" role="region" aria-label="${escapeHtml(label)}" tabindex="0">\n${html}</div>\n`;
      }
    }
  });

  const tokens = marked.lexer(markdown);
  const firstParagraph = tokens.find((token) => token.type === 'paragraph') as Tokens.Paragraph | undefined;
  const html = marked.parser(tokens);
  const description = firstParagraph
    ? htmlToText(new Marked({ gfm: true }).parseInline(firstParagraph.text) as string)
    : '';

  return {
    html,
    headings,
    title: headings.find((heading) => heading.depth === 1)?.text ?? null,
    description,
    text: htmlToText(html)
  };
}
