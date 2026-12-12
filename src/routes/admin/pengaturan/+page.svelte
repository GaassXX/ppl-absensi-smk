<script lang="ts">
  import { formatBytes } from "#lib/attendance/attachment-rules.js";
  import { ActionForm, ConfirmActionButton, FormSection, TextField } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  /** Contoh jendela absen selesai dengan aturan yang tersimpan, sama dengan hitungan di server (dibulatkan ke bawah). */
  const checkoutExamples = $derived(
    [45, 90].map((minutes) => ({ minutes, opensAt: Math.floor((minutes * data.checkout.afterPercent) / 100) })),
  );
</script>

<PageHeader
  title="Pengaturan"
  description="Pengaturan laporan untuk Guru BK dan wali kelas, jam pelajaran dan absen selesai, jam absen harian, serta lampiran surat izin."
/>
<ActionForm action="?/attention" submitLabel="Simpan pengaturan">
  <FormSection title="Siswa perlu perhatian">
    <p class="text-sm text-muted-foreground">
      Siswa ditandai "perlu perhatian" di halaman Guru BK dan wali kelas jika alpa <strong>atau</strong> terlambat mencapai batas di
      bawah dalam periode yang ditentukan. Alpa dihitung dari sesi pelajaran yang sudah berakhir, tanpa izin/sakit/dispensasi yang disetujui.
    </p>
    <div class="grid gap-4 sm:grid-cols-3">
      <TextField
        name="alpaMin"
        label="Batas alpa"
        type="number"
        inputmode="numeric"
        min={1}
        max={100}
        defaultValue={data.attention.alpaMin}
        hint="kali atau lebih"
        required
      />
      <TextField
        name="lateMin"
        label="Batas terlambat"
        type="number"
        inputmode="numeric"
        min={1}
        max={100}
        defaultValue={data.attention.lateMin}
        hint="kali atau lebih"
        required
      />
      <TextField
        name="periodDays"
        label="Periode (hari)"
        type="number"
        inputmode="numeric"
        min={7}
        max={180}
        defaultValue={data.attention.periodDays}
        hint="dihitung mundur dari hari ini"
        required
      />
    </div>
  </FormSection>
</ActionForm>

<ActionForm action="?/lesson" submitLabel="Simpan jam pelajaran" class="mt-8 flex max-w-xl flex-col gap-5">
  <FormSection title="Jam pelajaran">
    <p class="text-sm text-muted-foreground">
      Dipakai tombol <strong>1 JP</strong>, <strong>2 JP</strong>, dan seterusnya di form jadwal untuk mengisi jam selesai
      otomatis. Jadwal yang sudah ada tidak berubah.
    </p>
    <TextField
      name="lessonMinutes"
      label="Lama 1 jam pelajaran (menit)"
      type="number"
      inputmode="numeric"
      min={20}
      max={90}
      defaultValue={data.lesson.lessonMinutes}
      hint="Umumnya 45 menit. Antara 20 dan 90 menit."
      required
    />
  </FormSection>
</ActionForm>

<ActionForm action="?/checkout" submitLabel="Simpan aturan absen selesai" class="mt-8 flex max-w-xl flex-col gap-5">
  <FormSection title="Absen selesai">
    <p class="text-sm text-muted-foreground">
      Siswa memindai QR lagi menjelang akhir setiap pelajaran untuk menunjukkan ia masih di sekolah. Waktunya dihitung dari
      panjang pelajaran masing-masing, jadi pelajaran yang lebih panjang otomatis dibuka lebih lambat.
    </p>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField
        name="afterPercent"
        label="Dibuka setelah (% pelajaran)"
        type="number"
        inputmode="numeric"
        min={50}
        max={95}
        defaultValue={data.checkout.afterPercent}
        hint="Antara 50 dan 95. Umumnya 67 (dua pertiga pelajaran)."
        required
      />
      <TextField
        name="graceMinutes"
        label="Ditutup setelah selesai (menit)"
        type="number"
        inputmode="numeric"
        min={0}
        max={30}
        defaultValue={data.checkout.graceMinutes}
        hint="Antara 0 dan 30. Isi 0 jika harus selesai tepat saat pelajaran berakhir."
        required
      />
    </div>
    <ul class="list-disc pl-5 text-sm text-muted-foreground" data-testid="checkout-examples">
      {#each checkoutExamples as e (e.minutes)}
        <li>
          Pelajaran {e.minutes} menit: absen selesai dibuka di menit ke-{e.opensAt}, ditutup {data.checkout.graceMinutes} menit setelah
          pelajaran selesai.
        </li>
      {/each}
    </ul>
    <p class="text-sm text-muted-foreground">Contoh di atas memakai aturan yang sudah disimpan.</p>
  </FormSection>
</ActionForm>

<ActionForm action="?/daily" submitLabel="Simpan jam absen harian" class="mt-8 flex max-w-xl flex-col gap-5">
  <FormSection title="Absen harian">
    <p class="text-sm text-muted-foreground">
      Wali kelas membuka absen harian setiap pagi: absen pagi sebelum pelajaran pertama dan absen pulang sebelum siswa pulang.
      Jamnya sama untuk semua kelas. Siswa terlambat jika absen pagi lebih dari {data.lateAfterMinutes} menit setelah jam masuk.
    </p>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField name="startTime" label="Jam masuk" type="time" defaultValue={data.daily.startTime} required />
      <TextField name="endTime" label="Jam pulang" type="time" defaultValue={data.daily.endTime} required />
    </div>
    <TextField
      name="checkoutMinutes"
      label="Absen pulang dibuka (menit sebelum jam pulang)"
      type="number"
      inputmode="numeric"
      min={5}
      max={120}
      defaultValue={data.daily.checkoutMinutes}
      hint="Antara 5 dan 120. Absen pulang ditutup sama seperti absen selesai di atas."
      required
    />
    <p class="text-sm text-muted-foreground" data-testid="daily-example">
      Dengan aturan yang sudah disimpan: absen pagi dibuka wali kelas mulai {data.dailyOpensAt}, terlambat setelah
      {data.dailyLateAt}, dan absen pulang mulai {data.dailyCheckoutAt} sampai {data.checkout.graceMinutes} menit setelah jam pulang.
    </p>
  </FormSection>
</ActionForm>

<ActionForm action="?/attachment" submitLabel="Simpan aturan lampiran" class="mt-8 flex max-w-xl flex-col gap-5">
  <FormSection title="Lampiran surat izin dan surat dokter">
    <p class="text-sm text-muted-foreground">
      Siswa bisa melampirkan foto atau PDF surat saat mengajukan izin atau sakit. Lampiran hanya bisa dibuka siswa itu, orang
      tuanya, wali kelasnya, guru yang mengajar di kelasnya, Guru BK, dan Admin TU. Perubahan hanya berlaku untuk pengajuan
      berikutnya.
    </p>
    <TextField
      name="sickNoteMinDays"
      label="Surat dokter wajib jika sakit (hari sekolah)"
      type="number"
      inputmode="numeric"
      min={1}
      max={30}
      defaultValue={data.attachment.sickNoteMinDays}
      hint="Contoh: 5 berarti sakit Senin sampai Jumat wajib surat dokter. Sabtu, Minggu, dan hari libur tidak dihitung. Sakit yang diperpanjang tanpa jeda ikut dihitung."
      required
    />
    <TextField
      name="keepSemesters"
      label="Masa simpan lampiran (semester)"
      type="number"
      inputmode="numeric"
      min={1}
      max={6}
      defaultValue={data.attachment.keepSemesters}
      hint="Contoh: 1 berarti lampiran izin di semester Ganjil 2026/2027 dihapus setelah semester Genap 2026/2027 berakhir. Data izinnya tetap ada."
      required
    />
  </FormSection>
</ActionForm>

<section class="mt-6 flex max-w-xl flex-col gap-3" aria-labelledby="attachment-storage" data-testid="attachment-storage">
  <h2 id="attachment-storage" class="font-semibold">Penyimpanan lampiran</h2>
  <p class="text-sm">
    <strong>{data.attachmentStats.count}</strong> lampiran tersimpan, total
    <strong>{formatBytes(data.attachmentStats.bytes)}</strong>.
  </p>
  <p class="text-sm text-muted-foreground">
    Lampiran yang masa simpannya habis dihapus otomatis sekali sehari.
    {#if data.lastCleanup}
      Terakhir dibersihkan {data.lastCleanup.text}: {data.lastCleanup.expired} lampiran dihapus.
    {:else}
      Pembersihan belum pernah berjalan.
    {/if}
  </p>
  <ConfirmActionButton
    action="?/cleanupAttachments"
    label="Bersihkan sekarang"
    confirmLabel="Hapus lampiran yang masa simpannya sudah habis?"
  />
</section>
