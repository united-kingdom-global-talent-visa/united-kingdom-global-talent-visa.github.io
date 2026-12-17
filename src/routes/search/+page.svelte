<script lang="ts">
  import Breadcrumbs from '#lib/Breadcrumbs.svelte';
  import { page } from '$app/state';

  let { data } = $props();

  let query = $state('');

  // The header search box navigates to `/search/?<terms>` (SearchPicker's
  // contract: the bare query string, no key). Effects do not run while
  // prerendering, so there is no query string to read there.
  $effect(() => {
    const raw = page.url.search.slice(1).replace(/\+/g, ' ');
    let terms = raw;
    try {
      terms = decodeURIComponent(raw);
    } catch {
      // A malformed escape: search for the text as typed.
    }
    if (terms) query = terms;
  });

  const words = $derived(query.toLowerCase().split(/\s+/).filter(Boolean));

  // Every word typed has to appear in the page; title matches rank first.
  const matches = $derived(
    words.length
      ? data.entries
          .map((entry) => {
            const title = entry.title.toLowerCase();
            const text = entry.text.toLowerCase();
            if (!words.every((word) => title.includes(word) || text.includes(word))) return null;
            const score = words.filter((word) => title.includes(word)).length;
            return { entry, score, snippet: snippet(entry.text, words[0]) };
          })
          .filter((match) => match !== null)
          .sort((a, b) => b.score - a.score)
      : []
  );

  function snippet(text: string, word: string): string {
    const at = text.toLowerCase().indexOf(word);
    if (at < 0) return text.slice(0, 160) + (text.length > 160 ? '…' : '');
    const start = Math.max(0, at - 70);
    return (start > 0 ? '…' : '') + text.slice(start, at + 110) + (at + 110 < text.length ? '…' : '');
  }
</script>

<svelte:head>
  <title>{data.title}</title>
  <meta name="description" content="Search the UK Global Talent visa research notes." />
</svelte:head>

<Breadcrumbs trail={[{ href: '/', label: 'Home' }, { label: 'Search' }]} />

<div class="doc-header">
  <h1>Search</h1>
  <p class="hero-lede">Search all {data.entries.length} pages of research.</p>
</div>

<form class="finder-form" role="search" onsubmit={(event) => event.preventDefault()}>
  <label class="finder-label" for="site-search">Search the research</label>
  <input
    class="finder-input"
    id="site-search"
    type="search"
    autocomplete="off"
    placeholder="For example: endorsement fee, dependants, Tech Nation"
    bind:value={query}
  />
</form>

<p class="finder-count" aria-live="polite">
  {#if words.length}
    {matches.length} {matches.length === 1 ? 'page matches' : 'pages match'}
  {/if}
</p>

{#if words.length}
  {#if matches.length}
    <ul class="result-list">
      {#each matches as match (match.entry.href)}
        <li>
          <a href={match.entry.href}>{match.entry.title}</a>
          <span class="result-meta">{match.snippet}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="finder-empty">No page matches <strong>{query}</strong>.</p>
  {/if}
{:else}
  <ul class="result-list">
    {#each data.entries as entry (entry.href)}
      <li><a href={entry.href}>{entry.title}</a></li>
    {/each}
  </ul>
{/if}
