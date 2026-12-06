<script lang="ts">
  import AccountStatusCard from "#lib/components/account-status-card.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import CounselorForm from "../counselor-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const counselor = $derived(data.counselor);
</script>

<BackLink href="/admin/bk" label="Konselor BK" />
<PageHeader title={counselor.name} description="NIP {counselor.nip} · Guru BK" />
<div class="flex flex-col gap-6">
  <CounselorForm action="?/update" counselor={{ nip: counselor.nip, name: counselor.name, username: counselor.user.username }} />
  <AccountStatusCard action="?/setActive" username={counselor.user.username} isActive={counselor.user.isActive} />
</div>
