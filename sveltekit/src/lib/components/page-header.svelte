<script lang="ts">
  import type { Snippet } from "svelte";

  let { title, description, action }: { title: string; description?: string | Snippet; action?: Snippet } = $props();
</script>

<div class="mb-6 flex flex-wrap items-end justify-between gap-4">
  <div class="min-w-0">
    <h1 class="text-2xl font-bold md:text-[1.7rem]">{title}</h1>
    {#if description}
      <p class="mt-1 text-sm text-muted-foreground">
        {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
      </p>
    {/if}
  </div>
  {@render action?.()}
</div>
