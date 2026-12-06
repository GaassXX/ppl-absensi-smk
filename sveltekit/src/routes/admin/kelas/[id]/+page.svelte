<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import ClassForm from "../class-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const cls = $derived(data.cls);
</script>

<BackLink href="/admin/kelas?tahun={cls.academicYearId}" label="Kelas" />
<PageHeader title="Kelas {cls.name}">
  {#snippet description()}
    <!-- Spasi di awal blok {#if} dibuang Svelte, jadi " · " ditulis sebagai {" · "}, sama seperti di aplikasi lama.
         Aturan lint di bawah menganggap kurung kurawal itu tidak perlu, padahal tanpa itu spasinya hilang. -->
    <!-- eslint-disable-next-line svelte/no-useless-mustaches -->
    Tahun ajaran {cls.academicYearName} · {data.studentsNow} siswa saat ini · {cls.scheduleCount} jadwal{#if data.isCurrentYear && data.studentsNow > 0}{" · "}<a
        href="/admin/siswa?kelas={encodeURIComponent(cls.name)}"
        class="font-medium text-primary underline underline-offset-4"
      >
        Lihat daftar siswa
      </a>{/if}
  {/snippet}
</PageHeader>
<div class="flex flex-col gap-6">
  {#key cls.id}
    <ClassForm
      action="?/update"
      initial={data.initial}
      data={data.data}
      lockYear={cls.used ? "Tidak bisa diganti karena kelas ini sudah punya siswa, jadwal, atau kegiatan." : undefined}
      isEdit
    />
  {/key}
  <Card class="max-w-xl">
    <CardHeader>
      <CardTitle class="text-base">Hapus kelas</CardTitle>
      <CardDescription>
        {cls.used
          ? `Kelas ini sudah punya ${cls.enrollmentCount} riwayat siswa, ${cls.scheduleCount} jadwal, dan ${cls.eventCount} kegiatan kalender, jadi tidak bisa dihapus.`
          : "Kelas ini belum dipakai, jadi boleh dihapus."}
      </CardDescription>
    </CardHeader>
    {#if !cls.used}
      <CardContent>
        <ConfirmActionButton
          action="?/delete"
          label="Hapus kelas"
          confirmLabel="Hapus kelas {cls.name} ({cls.academicYearName})?"
          variant="destructive"
        />
      </CardContent>
    {/if}
  </Card>
</div>
