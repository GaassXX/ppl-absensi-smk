<script lang="ts">
  // Detail kehadiran siswa dari rekap kelas (src/app/admin/laporan/siswa/[id]/page.tsx).
  import PeriodFilter from "#lib/components/attendance/period-filter.svelte";
  import StudentHistory from "#lib/components/attendance/student-history.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href={data.backHref} label="Rekap kelas" />
<PageHeader title={data.name} description={data.description} />
<PeriodFilter from={data.from} to={data.to} />
<StudentHistory report={data.history} />
