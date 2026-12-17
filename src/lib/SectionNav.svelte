<script lang="ts">
  import { page } from '$app/state';
  import type { NavNode } from '#lib/types.js';

  let { nodes }: { nodes: NavNode[] } = $props();

  const current = $derived(page.url.pathname);

  /** Whether the visitor is on this page or somewhere below it. */
  function within(node: NavNode): boolean {
    return current === node.href || current.startsWith(node.href);
  }
</script>

{#snippet tree(items: NavNode[], depth: number)}
  <ul class="section-nav-list" data-depth={depth}>
    {#each items as node (node.href)}
      <li>
        <a href={node.href} aria-current={current === node.href ? 'page' : undefined}>{node.title}</a>
        {#if node.children.length && within(node)}
          {@render tree(node.children, depth + 1)}
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<nav class="section-nav" aria-labelledby="section-nav-heading">
  <h2 id="section-nav-heading" class="section-nav-heading">Sections</h2>
  {@render tree(nodes, 0)}
</nav>
