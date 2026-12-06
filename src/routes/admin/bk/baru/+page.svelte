<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import CounselorForm from "../counselor-form.svelte";
</script>

<BackLink href="/admin/bk" label="Konselor BK" />
<PageHeader title="Tambah Guru BK" />
<CounselorForm />
