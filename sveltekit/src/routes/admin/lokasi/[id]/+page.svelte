<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import { mapsUrl } from "#lib/maps.js";
  import LocationForm from "../location-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const location = $derived(data.location);
  const latitude = $derived(String(location.latitude));
  const longitude = $derived(String(location.longitude));
</script>

<BackLink href="/admin/lokasi" label="Lokasi sekolah" />
<PageHeader title={location.name}>
  {#snippet action()}
    <a href={mapsUrl(latitude, longitude)} target="_blank" rel="noopener noreferrer" class="text-sm underline underline-offset-4">
      Buka di Google Maps
    </a>
  {/snippet}
</PageHeader>
<div class="flex flex-col gap-6">
  <LocationForm
    action="?/update"
    location={{ name: location.name, latitude, longitude, radiusM: location.radiusM, isActive: location.isActive }}
  />
  {#if !location.isActive}
    <Card class="max-w-xl">
      <CardHeader>
        <CardTitle class="text-base">Hapus lokasi</CardTitle>
        <CardDescription>Lokasi yang tidak dipakai boleh dihapus.</CardDescription>
      </CardHeader>
      <CardContent>
        <ConfirmActionButton action="?/delete" label="Hapus lokasi" confirmLabel="Hapus lokasi ini?" variant="destructive" />
      </CardContent>
    </Card>
  {/if}
</div>
