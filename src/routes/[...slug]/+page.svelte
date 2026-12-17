<script lang="ts">
  import DocumentPage from '#lib/DocumentPage.svelte';
  let { data } = $props();
</script>

<DocumentPage page={data.page} />
