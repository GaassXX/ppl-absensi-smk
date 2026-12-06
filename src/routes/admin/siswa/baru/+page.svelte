<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import StudentForm from "../student-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink
  href={data.defaultClass ? `/admin/siswa?kelas=${encodeURIComponent(data.defaultClass.name)}` : "/admin/siswa"}
  label="Data siswa"
/>
<PageHeader
  title="Tambah Siswa"
  description="Akun login siswa dibuat otomatis dengan username = NIS. Untuk satu kelas sekaligus, pakai Impor CSV."
/>
<StudentForm
  classGroups={data.classGroups}
  defaultClassId={data.defaultClass?.id}
  defaultEntryYear={data.defaultEntryYear}
  parentOptions={data.parentOptions}
/>
