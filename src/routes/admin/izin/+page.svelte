<script lang="ts">
  // FR-11: antrean konfirmasi izin/sakit untuk Admin TU (src/app/admin/izin/page.tsx).
  import LeaveReviewTable from "#lib/components/attendance/leave-review-table.svelte";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Izin dan Sakit"
  description="Pengajuan izin/sakit dikonfirmasi oleh wali kelas masing-masing. Admin TU tetap bisa mengonfirmasi sebagai cadangan, misalnya jika wali kelas berhalangan atau kelas belum punya wali."
/>
<LeaveReviewTable
  leaves={data.leaves}
  current={data.current}
  pendingCount={data.pendingCount}
  basePath="/admin/izin"
  showHomeroom
/>
