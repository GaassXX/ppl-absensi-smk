<script lang="ts">
  // MD-06: dispensasi oleh wali kelas (src/app/guru/dispensasi/page.tsx).
  import DispensationManager from "#lib/components/attendance/dispensation-manager.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<div class="flex flex-col gap-4">
  <div>
    <h1 class="text-2xl font-bold">Dispensasi</h1>
    <p class="text-sm text-muted-foreground">Untuk siswa yang ikut kegiatan sekolah, misalnya lomba, OSIS, atau paskibra.</p>
  </div>
  <DispensationManager
    basePath="/guru/dispensasi"
    classNames={data.classNames}
    className={data.className}
    students={data.students}
    today={data.today}
    dispensations={data.dispensations}
    classDispensations={data.classDispensations}
    homeroomLabel={data.homeroomLabel}
    notHomeroomMessage={data.notHomeroomMessage}
    currentUserId={data.currentUserId}
    isAdmin={false}
  />
</div>
