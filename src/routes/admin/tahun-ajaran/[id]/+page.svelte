<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ActionForm, ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import YearFields from "../year-fields.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const year = $derived(data.year);
  const deletable = $derived(year.classCount === 0 && year.scheduleCount === 0);
</script>

<BackLink href="/admin/tahun-ajaran" label="Tahun ajaran" />
<PageHeader title="Tahun Ajaran {year.name}" description="{year.classCount} kelas · {year.scheduleCount} jadwal" />
<div class="flex flex-col gap-6">
  <ActionForm action="?/update" submitLabel="Simpan perubahan">
    <YearFields startYear={data.startYear} dates={data.dates} />
  </ActionForm>
  <Card class="max-w-xl">
    <CardHeader>
      <CardTitle class="text-base">Hapus tahun ajaran</CardTitle>
      <CardDescription>
        {deletable
          ? "Tahun ajaran ini belum punya kelas dan jadwal, jadi boleh dihapus."
          : "Tahun ajaran yang sudah punya kelas atau jadwal tidak bisa dihapus, supaya riwayat kehadiran tetap utuh."}
      </CardDescription>
    </CardHeader>
    {#if deletable}
      <CardContent>
        <ConfirmActionButton
          action="?/delete"
          label="Hapus tahun ajaran"
          confirmLabel="Hapus tahun ajaran {year.name} beserta kedua semesternya?"
          variant="destructive"
        />
      </CardContent>
    {/if}
  </Card>
</div>
