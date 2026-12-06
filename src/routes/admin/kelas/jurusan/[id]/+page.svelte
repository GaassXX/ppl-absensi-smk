<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import MajorForm from "../major-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const major = $derived(data.major);
</script>

<BackLink href="/admin/kelas/jurusan" label="Jurusan" />
<PageHeader title="Jurusan {major.code}" description="{major.name} · dipakai {major.classCount} kelas" />
<div class="flex flex-col gap-6">
  <MajorForm action="?/update" {major} />
  <Card class="max-w-xl">
    <CardHeader>
      <CardTitle class="text-base">Hapus jurusan</CardTitle>
      <CardDescription>
        {major.classCount > 0
          ? "Jurusan yang sudah dipakai kelas tidak bisa dihapus."
          : "Jurusan ini belum dipakai kelas, jadi boleh dihapus."}
      </CardDescription>
    </CardHeader>
    {#if major.classCount === 0}
      <CardContent>
        <ConfirmActionButton
          action="?/delete"
          label="Hapus jurusan"
          confirmLabel="Hapus jurusan {major.code}?"
          variant="destructive"
        />
      </CardContent>
    {/if}
  </Card>
</div>
