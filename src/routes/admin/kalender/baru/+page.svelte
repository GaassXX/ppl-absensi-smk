<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import EventForm from "../event-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href="/admin/kalender" label="Kalender" />
<PageHeader title="Tambah Libur / Kegiatan" />
<EventForm years={data.years} teacherOptions={data.teacherOptions} today={data.today} />
