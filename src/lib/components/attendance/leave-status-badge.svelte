<script lang="ts">
  // Status pengajuan izin/sakit/dispensasi (LeaveStatusBadge di leave-badge.tsx).
  import { Badge } from "#lib/components/ui/badge/index.js";
  import type { LeaveStatus } from "#lib/enums.js";

  let { status }: { status: LeaveStatus } = $props();
</script>

{#if status === "APPROVED"}
  <Badge variant="success">Disetujui</Badge>
{:else if status === "REJECTED"}
  <Badge variant="destructive">Ditolak</Badge>
{:else}
  <Badge variant="warning">Menunggu</Badge>
{/if}
