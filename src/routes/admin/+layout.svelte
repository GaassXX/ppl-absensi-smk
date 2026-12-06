<script lang="ts">
  import AdminShell from "#lib/components/layout/admin-shell.svelte";
  import SemesterContext from "#lib/components/layout/semester-context.svelte";
  import type { LayoutProps } from "./$types";

  let { data, children }: LayoutProps = $props();
</script>

<AdminShell user={data.user}>
  {#snippet context()}
    <SemesterContext context={data.semesterContext} manageHref="/admin/tahun-ajaran" />
  {/snippet}
  {@render children()}
</AdminShell>
