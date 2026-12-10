<script lang="ts">
  import CalendarDays from "@lucide/svelte/icons/calendar-days";
  import AccountStatusCard from "#lib/components/account-status-card.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import TeacherForm from "../teacher-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const teacher = $derived(data.teacher);
</script>

<BackLink href="/admin/guru" label="Data guru" />
<PageHeader title={teacher.name} description="NIP {teacher.nip} · {teacher.scheduleCount} jadwal mengajar">
  {#snippet action()}
    <a href="/admin/jadwal?guru={teacher.id}" class={buttonVariants({ variant: "outline" })}>
      <CalendarDays aria-hidden="true" />
      Lihat jadwal
    </a>
  {/snippet}
</PageHeader>
<div class="flex flex-col gap-6">
  <TeacherForm action="?/update" teacher={{ nip: teacher.nip, name: teacher.name, username: teacher.user.username }} />
  <AccountStatusCard action="?/setActive" username={teacher.user.username} isActive={teacher.user.isActive} class="max-w-none" />
</div>
