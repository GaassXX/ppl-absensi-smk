<script lang="ts">
  // MD-04: riwayat satu siswa untuk wali kelasnya (src/app/guru/kelas/siswa/[id]/page.tsx).
  import CounselingNotes from "#lib/components/attendance/counseling-notes.svelte";
  import PeriodFilter from "#lib/components/attendance/period-filter.svelte";
  import StudentHistory from "#lib/components/attendance/student-history.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<div class="flex flex-col gap-4">
  <div>
    <BackLink
      href="/guru/kelas?kelas={encodeURIComponent(data.student.className)}&dari={data.from}&sampai={data.to}"
      label="Kelas Saya"
    />
    <h1 class="text-2xl font-bold">{data.student.name}</h1>
    <p class="text-sm text-muted-foreground">NIS {data.student.nis} · {data.student.className}</p>
  </div>
  <PeriodFilter from={data.from} to={data.to} />
  <StudentHistory report={data.history} />
  <section class="flex flex-col gap-2">
    <h2 class="font-semibold">Catatan tindak lanjut BK</h2>
    <CounselingNotes notes={data.notes} />
  </section>
</div>
