<script lang="ts">
  import type { Snippet } from "svelte";

  let { colSpan, children }: { colSpan: number; children: Snippet } = $props();
</script>

<tr>
  <td colspan={colSpan} class="py-12 text-center text-sm text-muted-foreground">
    {@render children()}
  </td>
</tr>
