<script lang="ts">
  import AccountStatusCard from "#lib/components/account-status-card.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Card, CardContent, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import ParentForm from "../parent-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const parent = $derived(data.parent);
</script>

<BackLink href="/admin/orang-tua" label="Data orang tua" />
<PageHeader title={parent.name} />
<div class="flex flex-col gap-6">
  <ParentForm action="?/update" parent={{ name: parent.name, username: parent.user.username }} />
  <Card class="max-w-xl">
    <CardHeader>
      <CardTitle class="text-base">Anak yang terhubung</CardTitle>
    </CardHeader>
    <CardContent>
      {#if parent.children.length === 0}
        <p class="text-sm text-muted-foreground">Belum ada. Pilih orang tua ini di halaman ubah siswa untuk menghubungkan.</p>
      {:else}
        <ul class="flex flex-col gap-1 text-sm">
          {#each parent.children as s (s.id)}
            <li>
              <a href="/admin/siswa/{s.id}" class="underline underline-offset-4">{s.name}</a>
              <span class="text-muted-foreground">NIS {s.nis} · {s.classLabel}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </CardContent>
  </Card>
  <AccountStatusCard action="?/setActive" username={parent.user.username} isActive={parent.user.isActive} />
</div>
