<script lang="ts">
  import Breadcrumbs from '#lib/Breadcrumbs.svelte';
  import { SITE_NAME } from '#lib/types.js';
  import type { PageData } from '#lib/types.js';

  let { page }: { page: PageData } = $props();

  const fullTitle = $derived(page.path === '' ? SITE_NAME : `${page.title} — ${SITE_NAME}`);
</script>

<svelte:head>
  <title>{fullTitle}</title>
  {#if page.description}
    <meta name="description" content={page.description} />
  {/if}
</svelte:head>

{#if page.breadcrumbs.length}
  <Breadcrumbs trail={page.breadcrumbs} />
{/if}

<div class="doc-header">
  <h1 id={page.titleId}>{page.title}</h1>
</div>

{#if page.contents.length >= 3}
  <nav class="contents-nav" aria-labelledby="contents-heading">
    <h2 id="contents-heading">On this page</h2>
    <ul class="contents-list">
      {#each page.contents as entry (entry.id)}
        <li class="contents-list-item"><a href="#{entry.id}">{entry.text}</a></li>
      {/each}
    </ul>
  </nav>
{/if}

<article class="prose">
  <!-- Rendered at build time from the research repository's Markdown. -->
  {@html page.html}
</article>

{#if page.children.length}
  <section class="child-pages" aria-labelledby="child-pages-heading">
    <h2 id="child-pages-heading">Pages in this section</h2>
    <ul class="result-list">
      {#each page.children as child (child.href)}
        <li>
          <a href={child.href}>{child.title}</a>
          {#if child.description}<span class="result-meta">{child.description}</span>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
