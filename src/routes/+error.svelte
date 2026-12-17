<script lang="ts">
  import { page } from '$app/state';
  import { SITE_NAME } from '#lib/types.js';
</script>

<svelte:head>
  <title>{page.status === 404 ? 'Page not found' : 'Error'} — {SITE_NAME}</title>
</svelte:head>

<div class="doc-header">
  <h1>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
</div>

<div class="prose">
  {#if page.status === 404}
    <p>There is no page at this address. It may have moved, or the research may not cover it yet.</p>
  {:else}
    <p>{page.error?.message}</p>
  {/if}
  <p>Try the <a href="/">home page</a> or <a href="/search/">search the research</a>.</p>
</div>
