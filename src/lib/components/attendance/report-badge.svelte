<script lang="ts" module>
  import type { ReportStatus } from "#lib/attendance/report-rules.js";

  export const REPORT_LABEL: Record<ReportStatus, string> = {
    HADIR: "Hadir",
    TERLAMBAT: "Terlambat",
    IZIN: "Izin",
    SAKIT: "Sakit",
    DISPENSASI: "Dispensasi",
    PKL: "PKL",
    MENUNGGU: "Izin menunggu",
    ALPA: "Alpa",
    BELUM: "Sedang berlangsung",
  };

  const REPORT_VARIANT = {
    HADIR: "success",
    TERLAMBAT: "warning",
    IZIN: "info",
    SAKIT: "info",
    DISPENSASI: "info",
    PKL: "info",
    MENUNGGU: "outline",
    ALPA: "destructive",
    BELUM: "outline",
  } as const satisfies Record<ReportStatus, string>;
</script>

<script lang="ts">
  // Status satu sesi di riwayat siswa (report-badge.tsx).
  import { Badge } from "#lib/components/ui/badge/index.js";

  let { status }: { status: ReportStatus } = $props();
</script>

<Badge variant={REPORT_VARIANT[status]}>{REPORT_LABEL[status]}</Badge>
