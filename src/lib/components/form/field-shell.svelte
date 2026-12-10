<script lang="ts">
  import type { Snippet } from "svelte";
  import { Label } from "#lib/components/ui/label/index.js";

  let {
    id,
    label,
    hint,
    error,
    children,
  }: { id: string; label: string; hint?: string | Snippet; error?: string; children: Snippet } = $props();
</script>

<div class="flex flex-col gap-2">
  <Label for={id}>{label}</Label>
  {@render children()}
  {#if hint && !error}
    <div id="{id}-hint" class="text-sm text-muted-foreground">
      {#if typeof hint === "string"}{hint}{:else}{@render hint()}{/if}
    </div>
  {/if}
  {#if error}
    <p id="{id}-error" class="text-sm text-destructive">{error}</p>
  {/if}
</div>
