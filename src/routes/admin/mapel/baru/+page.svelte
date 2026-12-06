<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import SubjectForm from "../subject-form.svelte";
</script>

<BackLink href="/admin/mapel" label="Mata pelajaran" />
<PageHeader title="Tambah Mapel" />
<SubjectForm />
