<script lang="ts">
  // Penanda sesi yang sedang berjalan, dengan titik berkedip (dari LiveBadge di status-badge.tsx).
  import { Badge } from "#lib/components/ui/badge/index.js";

  let { label = "Aktif" }: { label?: string } = $props();
</script>

<Badge variant="success">
  <span class="relative flex size-1.5" aria-hidden="true">
    <span class="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75"></span>
    <span class="relative inline-flex size-1.5 rounded-full bg-success"></span>
  </span>
  {label}
</Badge>
