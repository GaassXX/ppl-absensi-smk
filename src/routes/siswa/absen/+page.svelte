<script lang="ts">
  import AttendanceFlow from "./attendance-flow.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<div class="flex flex-col gap-4">
  <div>
    <h1 class="text-2xl font-bold">Absen</h1>
    <p class="text-sm text-muted-foreground">
      Pastikan Anda berada di area sekolah dan GPS aktif. Akurasi lokasi minimal {data.maxGpsAccuracyM} m.
    </p>
  </div>
  <AttendanceFlow initialToken={data.token} maxAccuracyM={data.maxGpsAccuracyM} />
</div>
