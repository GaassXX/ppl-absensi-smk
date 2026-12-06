<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import TeacherForm from "../teacher-form.svelte";
</script>

<BackLink href="/admin/guru" label="Data guru" />
<PageHeader title="Tambah Guru" />
<TeacherForm />
