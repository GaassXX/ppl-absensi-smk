<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import LocationForm from "../location-form.svelte";
</script>

<BackLink href="/admin/lokasi" label="Lokasi sekolah" />
<PageHeader title="Tambah Lokasi" />
<LocationForm />
