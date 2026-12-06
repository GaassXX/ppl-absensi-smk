<script lang="ts">
  // Riwayat kehadiran siswa per bulan (src/app/siswa/riwayat/page.tsx).
  import StudentHistory from "#lib/components/attendance/student-history.svelte";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import { selectClassName } from "#lib/styles.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<div class="flex flex-col gap-5">
  <h1 class="text-2xl font-bold">Riwayat kehadiran</h1>
  <form method="get" class="flex gap-2">
    <select name="bulan" value={data.month} aria-label="Bulan" class={selectClassName}>
      {#each data.months as m (m.value)}
        <option value={m.value}>{m.label}</option>
      {/each}
    </select>
    <button type="submit" class={legacyButtonVariants({ variant: "outline" })}>Tampilkan</button>
  </form>
  <p class="text-sm text-muted-foreground">
    Angka dihitung per pelajaran (sesi absensi) di bulan {data.monthText}, sama dengan yang dilihat orang tua dan wali kelas.
  </p>
  <StudentHistory report={data.history} />
</div>
