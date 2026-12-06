<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ActionForm } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import YearFields from "../year-fields.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href="/admin/tahun-ajaran" label="Tahun ajaran" />
<PageHeader
  title="Tambah Tahun Ajaran"
  description="Pilih tahun mulai. Nama dan tanggal terisi otomatis, lalu sesuaikan dengan kalender pendidikan."
/>
<ActionForm submitLabel="Tambah tahun ajaran">
  <YearFields startYear={data.suggested} startYearOptions={data.options} />
</ActionForm>
