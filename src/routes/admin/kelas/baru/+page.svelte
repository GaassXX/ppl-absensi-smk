<script lang="ts">
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import ClassForm from "../class-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if !data.initial || data.data.majors.length === 0}
  <BackLink href="/admin/kelas" label="Kelas" />
  <PageHeader title="Tambah Kelas" />
  <p class="surface p-5 text-base">
    {#if !data.initial}
      Belum ada tahun ajaran.
      <a href="/admin/tahun-ajaran/baru" class="font-medium text-primary underline underline-offset-4">Tambah tahun ajaran</a>
      lebih dulu.
    {:else}
      Belum ada jurusan.
      <a href="/admin/kelas/jurusan" class="font-medium text-primary underline underline-offset-4">Tambah jurusan</a>
      lebih dulu, misalnya RPL atau TKJ.
    {/if}
  </p>
{:else}
  <BackLink href="/admin/kelas?tahun={data.yearId}" label="Kelas" />
  <PageHeader title="Tambah Kelas">
    {#snippet description()}
      Untuk beberapa rombel sekaligus, pakai
      <a href="/admin/kelas/tambah-banyak?tahun={data.yearId}" class="font-medium text-primary underline underline-offset-4">
        Tambah beberapa kelas
      </a>.
    {/snippet}
  </PageHeader>
  <ClassForm initial={data.initial} data={data.data} returnTo={data.returnTo} />
{/if}
