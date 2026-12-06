<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import ScheduleForm from "../schedule-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const schedule = $derived(data.schedule);
</script>

<BackLink
  href="/admin/jadwal?semester={schedule.semesterId}&kelas={encodeURIComponent(schedule.className)}"
  label="Jadwal pelajaran"
/>
<PageHeader title="{schedule.subjectName} · {schedule.className}">
  {#snippet description()}
    <span class="flex flex-wrap items-center gap-2">
      {schedule.semesterLabel} · {schedule.when} · dipakai {schedule.used} sesi
      {#if !schedule.isActive}<Badge variant="outline">Nonaktif</Badge>{/if}
    </span>
  {/snippet}
</PageHeader>
<div class="flex flex-col gap-6">
  {#key schedule.id}
    <ScheduleForm
      action="?/update"
      isEdit
      initial={data.initial}
      locked={schedule.used > 0
        ? `Semester, kelas, dan mapel terkunci karena jadwal ini sudah dipakai di ${schedule.used} sesi absensi. Guru, hari, dan jam tetap bisa diubah. Jika kelas atau mapelnya berubah, nonaktifkan jadwal ini lalu buat jadwal baru.`
        : undefined}
      semesters={data.semesters}
      classesByYear={data.classesByYear}
      subjects={data.subjects}
      teachers={data.teachers}
      lessonMinutes={data.lessonMinutes}
    />
  {/key}
  <Card class="max-w-xl">
    {#if schedule.isActive}
      <CardHeader>
        <CardTitle class="text-base">{schedule.used > 0 ? "Nonaktifkan jadwal" : "Hapus atau nonaktifkan jadwal"}</CardTitle>
        <CardDescription>
          Jadwal nonaktif tidak muncul di beranda guru dan siswa, tetapi riwayat sesinya tetap tersimpan.{schedule.used > 0
            ? " Jadwal yang sudah dipakai sesi tidak bisa dihapus."
            : " Jadwal ini belum pernah dipakai sesi, jadi juga boleh dihapus."}
        </CardDescription>
      </CardHeader>
      <CardContent class="flex flex-wrap gap-4">
        <ConfirmActionButton
          action="?/setActive"
          fields={{ active: "false" }}
          label="Nonaktifkan jadwal"
          confirmLabel="Nonaktifkan jadwal {schedule.subjectName} {schedule.className}, {schedule.when}?"
          variant="outline"
        />
        {#if schedule.used === 0}
          <ConfirmActionButton action="?/delete" label="Hapus jadwal" confirmLabel="Hapus jadwal ini?" variant="destructive" />
        {/if}
      </CardContent>
    {:else}
      <CardHeader>
        <CardTitle class="text-base">Jadwal nonaktif</CardTitle>
        <CardDescription>
          Aktifkan lagi agar jadwal muncul di beranda guru dan siswa. Pengecekan bentrok tetap berlaku.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ConfirmActionButton action="?/setActive" fields={{ active: "true" }} label="Aktifkan lagi" variant="default" />
      </CardContent>
    {/if}
  </Card>
</div>
