<script lang="ts">
  // MD-05: wali kelas mengonfirmasi izin/sakit siswa di kelasnya (src/app/guru/izin/page.tsx).
  import LeaveReviewTable from "#lib/components/attendance/leave-review-table.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if data.classNames.length === 0}
  <div class="flex flex-col gap-2">
    <h1 class="text-2xl font-bold">Izin / Sakit</h1>
    <p class="text-sm text-muted-foreground">
      Konfirmasi izin hanya untuk wali kelas. Anda belum ditetapkan sebagai wali kelas; hubungi Admin TU.
    </p>
  </div>
{:else}
  <div class="flex flex-col gap-4">
    <div>
      <h1 class="text-2xl font-bold">Izin / Sakit</h1>
      <p class="text-sm text-muted-foreground">
        Pengajuan siswa kelas {data.classNames.join(", ")}. Anda sebagai wali kelas yang mengonfirmasi.
      </p>
    </div>
    <div>
      <LeaveReviewTable leaves={data.leaves} current={data.current} pendingCount={data.pendingCount} basePath="/guru/izin" />
    </div>
  </div>
{/if}
