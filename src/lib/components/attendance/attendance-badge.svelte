<script lang="ts" module>
  import type { RosterStatus } from "#lib/attendance/report-rules.js";

  const LABEL: Record<RosterStatus, string> = {
    HADIR: "Hadir",
    TERLAMBAT: "Terlambat",
    IZIN: "Izin",
    SAKIT: "Sakit",
    DISPENSASI: "Dispensasi",
    PKL: "PKL",
    MENUNGGU_IZIN: "Izin menunggu",
    BELUM: "Belum absen",
  };

  const VARIANT: Record<RosterStatus, "success" | "warning" | "info" | "destructive" | "outline"> = {
    HADIR: "success",
    TERLAMBAT: "warning",
    IZIN: "info",
    SAKIT: "info",
    DISPENSASI: "info",
    PKL: "info",
    MENUNGGU_IZIN: "outline",
    BELUM: "outline",
  };
</script>

<script lang="ts">
  // Status kehadiran satu siswa di satu sesi (dari AttendanceBadge di status-badge.tsx).
  import { Badge } from "#lib/components/ui/badge/index.js";

  let { status, ended = false }: { status: RosterStatus; ended?: boolean } = $props();

  // Setelah sesi berakhir, "Belum absen" berarti tidak hadir tanpa keterangan (alpa).
  const absent = $derived(status === "BELUM" && ended);
</script>

<Badge variant={absent ? "destructive" : VARIANT[status]}>{absent ? "Tidak hadir" : LABEL[status]}</Badge>
