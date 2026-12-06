<script lang="ts">
  import { formatBytes } from "#lib/attendance/attachment-rules.js";
  import { ActionForm, ConfirmActionButton, FormSection, TextField } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Pengaturan"
  description="Pengaturan laporan untuk Guru BK dan wali kelas, jam pelajaran untuk form jadwal, dan lampiran surat izin."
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

<ActionForm action="?/attachment" submitLabel="Simpan aturan lampiran" class="mt-8 flex max-w-xl flex-col gap-5">
  <FormSection title="Lampiran surat izin dan surat dokter">
    <p class="text-sm text-muted-foreground">
      Siswa bisa melampirkan foto atau PDF surat saat mengajukan izin atau sakit. Lampiran hanya bisa dibuka siswa itu, orang
      tuanya, wali kelasnya, Guru BK, dan Admin TU. Perubahan hanya berlaku untuk pengajuan berikutnya.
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
