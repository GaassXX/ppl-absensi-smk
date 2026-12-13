<script lang="ts">
  // Status pengajuan izin/sakit/dispensasi (LeaveStatusBadge di leave-badge.tsx).
  // PKL (D-27) dicatat Admin TU tanpa persetujuan, jadi labelnya "Tercatat", bukan "Disetujui".
  import { Badge } from "#lib/components/ui/badge/index.js";
  import type { LeaveStatus, LeaveType } from "#lib/enums.js";

  let { status, type }: { status: LeaveStatus; type?: LeaveType } = $props();
</script>

{#if type === "PKL"}
  <Badge variant="info">Tercatat</Badge>
{:else if status === "APPROVED"}
  <Badge variant="success">Disetujui</Badge>
{:else if status === "REJECTED"}
  <Badge variant="destructive">Ditolak</Badge>
{:else}
  <Badge variant="warning">Menunggu</Badge>
{/if}
