<script lang="ts">
  // MD-06: dispensasi oleh Admin TU (src/app/admin/dispensasi/page.tsx).
  import DispensationManager from "#lib/components/attendance/dispensation-manager.svelte";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Dispensasi"
  description="Untuk siswa yang ikut kegiatan sekolah, misalnya lomba, OSIS, atau paskibra. Siswa PKL dicatat di menu PKL."
/>
<DispensationManager
  basePath="/admin/dispensasi"
  classNames={data.classNames}
  className={data.className}
  students={data.students}
  today={data.today}
  dispensations={data.dispensations}
  classDispensations={data.classDispensations}
  currentUserId={data.currentUserId}
  isAdmin
/>
