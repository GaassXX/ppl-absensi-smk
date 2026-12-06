<script lang="ts">
  import type { Snippet } from "svelte";

  let { title, children }: { title: string; children: Snippet } = $props();
</script>

<fieldset class="surface flex flex-col gap-5 p-5 pt-4">
  <legend class="sr-only">{title}</legend>
  <p class="-mx-5 border-b px-5 pb-3 text-sm font-semibold" aria-hidden="true">{title}</p>
  {@render children()}
</fieldset>
