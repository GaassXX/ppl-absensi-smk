<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ActionForm } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import BulkFields from "./bulk-fields.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href="/admin/kelas?tahun={data.yearId}" label="Kelas" />
<PageHeader
  title="Tambah Beberapa Kelas"
  description="Buat semua rombel satu tingkat dan satu jurusan sekaligus. Kelas yang sudah ada dilewati."
/>
<ActionForm submitLabel="Tambah kelas">
  <BulkFields yearId={data.yearId} years={data.years} majors={data.majors} existingByYear={data.existingByYear} />
</ActionForm>
