<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import ScheduleForm from "../schedule-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if !data.semesterId || data.subjects.length === 0}
  <BackLink href="/admin/jadwal" label="Jadwal pelajaran" />
  <PageHeader title="Tambah Jadwal" />
  <p class="surface p-5 text-base">
    {#if !data.semesterId}
      Belum ada semester.
      <a href="/admin/tahun-ajaran/baru" class="font-medium text-primary underline underline-offset-4">Tambah tahun ajaran</a>
      lebih dulu.
    {:else}
      Belum ada mata pelajaran aktif.
      <a href="/admin/mapel/baru" class="font-medium text-primary underline underline-offset-4">Tambah mapel</a>
      lebih dulu.
    {/if}
  </p>
{:else}
  <BackLink href="/admin/jadwal?semester={data.semesterId}" label="Jadwal pelajaran" />
  <PageHeader title="Tambah Jadwal" />
  <ScheduleForm
    initial={{ semesterId: data.semesterId, classId: data.classId }}
    semesters={data.semesters}
    classesByYear={data.classesByYear}
    subjects={data.subjects}
    teachers={data.teachers}
    lessonMinutes={data.lessonMinutes}
  />
{/if}
