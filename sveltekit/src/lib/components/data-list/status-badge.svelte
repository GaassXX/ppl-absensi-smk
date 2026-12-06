<script lang="ts">
  import { Badge } from "#lib/components/ui/badge/index.js";

  let { active }: { active: boolean } = $props();
</script>

{#if active}
  <Badge variant="success">Aktif</Badge>
{:else}
  <Badge variant="destructive">Nonaktif</Badge>
{/if}
