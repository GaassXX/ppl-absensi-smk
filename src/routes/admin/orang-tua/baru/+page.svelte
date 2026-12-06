<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import ParentForm from "../parent-form.svelte";
</script>

<BackLink href="/admin/orang-tua" label="Data orang tua" />
<PageHeader title="Tambah Orang Tua" description="Setelah akun dibuat, hubungkan ke anak dari halaman ubah siswa." />
<ParentForm />
