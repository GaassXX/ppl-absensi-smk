<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import SubjectForm from "../subject-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const subject = $derived(data.subject);
  const used = $derived(subject.scheduleCount > 0);
</script>

<BackLink href="/admin/mapel" label="Mata pelajaran" />
<PageHeader title={subject.name} description="Dipakai {subject.scheduleCount} jadwal" />
<div class="flex flex-col gap-6">
  <SubjectForm action="?/update" {subject} />
  <!-- Selalu tampil, agar admin tahu kenapa tombol hapus tidak ada dan apa gantinya. -->
  <Card class="max-w-xl">
    <CardHeader>
      <CardTitle class="text-base">Hapus mapel</CardTitle>
      <CardDescription>
        {used
          ? `Mapel ini dipakai ${subject.scheduleCount} jadwal, jadi tidak bisa dihapus. Jika tidak diajarkan lagi, hilangkan centang Aktif di atas agar tidak muncul di form jadwal.`
          : "Mapel ini belum dipakai jadwal, jadi boleh dihapus."}
      </CardDescription>
    </CardHeader>
    {#if !used}
      <CardContent>
        <ConfirmActionButton
          action="?/delete"
          label="Hapus mapel"
          confirmLabel="Hapus mapel {subject.name}?"
          variant="destructive"
        />
      </CardContent>
    {/if}
  </Card>
</div>
