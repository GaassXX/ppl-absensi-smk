<script lang="ts">
  // D-27: catatan PKL oleh Admin TU. Pilih kelas, centang siswa (biasanya satu kelas sekaligus), isi tanggal dan
  // tempat PKL. Aturannya ditulis di halaman, angkanya sama dengan pemeriksaan di #lib/server/internship.ts.
  import { formatLeaveRange } from "#lib/attendance/labels.js";
  import InternshipEndForm from "#lib/components/attendance/internship-end-form.svelte";
  import { EmptyRow } from "#lib/components/data-list/index.js";
  import { ActionForm, ConfirmActionButton, FieldError, TextField } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { selectClassName } from "#lib/styles.js";
  import { INTERNSHIP_MAX_AHEAD_DAYS, INTERNSHIP_MAX_BACKDATE_DAYS, INTERNSHIP_MAX_DAYS } from "#lib/validation/leave.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const STATE = {
    BELUM: { label: "Belum mulai", variant: "outline" },
    BERJALAN: { label: "Sedang PKL", variant: "info" },
    SELESAI: { label: "Selesai", variant: "secondary" },
  } as const;

  let studentList = $state<HTMLElement>();
  /** Centang atau hapus centang semua siswa. Langsung ke DOM supaya tetap ikut dikosongkan saat form direset. */
  function checkAll(checked: boolean) {
    studentList?.querySelectorAll<HTMLInputElement>('input[name="studentIds"]').forEach((c) => (c.checked = checked));
  }
</script>

<PageHeader
  title="PKL"
  description="Catat siswa yang sedang praktik kerja lapangan, supaya absensinya di sekolah tidak dihitung alpa."
/>

<div class="flex flex-col gap-6">
  <section class="surface flex flex-col gap-2 p-4" aria-labelledby="pkl-rules" data-testid="pkl-rules">
    <h2 id="pkl-rules" class="font-semibold">Aturan PKL</h2>
    <ul class="flex list-disc flex-col gap-1 pl-5 text-sm">
      <li>Dicatat oleh <strong>Admin TU</strong>, bisa satu kelas sekaligus. Langsung berlaku tanpa persetujuan.</li>
      <li>
        Selama PKL, siswa <strong>tidak dihitung hadir dan tidak dihitung alpa</strong>. Di daftar hadir guru statusnya
        <strong>PKL</strong>, dan di laporan tercatat di kolom PKL. Persentase kehadiran hanya dihitung dari pelajaran di luar
        PKL.
      </li>
      <li>
        Tanggal mulai paling lama {INTERNSHIP_MAX_BACKDATE_DAYS} hari yang lalu dan paling jauh {INTERNSHIP_MAX_AHEAD_DAYS} hari ke
        depan. Satu catatan PKL paling lama {INTERNSHIP_MAX_DAYS} hari.
      </li>
      <li>Siswa yang sudah punya izin, sakit, dispensasi, atau PKL di rentang tanggal itu dilewati.</li>
      <li>
        Siswa ditarik lebih awal atau PKL diperpanjang? Pakai <strong>Ubah tanggal selesai</strong> di daftar bawah. Salah input?
        Pakai <strong>Hapus</strong>.
      </li>
    </ul>
  </section>

  <section class="surface flex flex-col gap-4 p-4">
    <h2 class="font-semibold">Catat PKL</h2>
    <form method="get" action="/admin/pkl" class="flex flex-wrap items-end gap-2">
      <label class="flex flex-col gap-1 text-sm font-medium">
        Kelas
        <select name="kelas" value={data.className ?? ""} class="{selectClassName} min-w-40">
          <option value="">Pilih kelas</option>
          {#each data.classNames as c (c)}
            <option value={c}>{c}</option>
          {/each}
        </select>
      </label>
      <button type="submit" class={buttonVariants({ variant: "outline" })}>Tampilkan siswa</button>
    </form>

    {#if data.className}
      <ActionForm action="?/create" submitLabel="Simpan PKL" class="flex flex-col gap-4">
        <fieldset class="flex flex-col gap-2" bind:this={studentList}>
          <legend class="mb-1 text-sm font-medium">Siswa kelas {data.className}</legend>
          {#if data.students.length === 0}
            <p class="text-sm text-muted-foreground">Tidak ada siswa aktif di kelas ini.</p>
          {:else}
            <div class="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onclick={() => checkAll(true)}>Pilih semua</Button>
              <Button type="button" variant="ghost" onclick={() => checkAll(false)}>Hapus pilihan</Button>
            </div>
          {/if}
          <div class="grid gap-1 sm:grid-cols-2">
            {#each data.students as s (s.id)}
              <label class="flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted md:min-h-0">
                <input type="checkbox" name="studentIds" value={s.id} class="size-5 shrink-0 accent-primary md:size-4" />
                <span>{s.name} <span class="font-mono text-sm text-muted-foreground">{s.nis}</span></span>
              </label>
            {/each}
          </div>
          <FieldError name="studentIds" />
        </fieldset>
        <div class="grid grid-cols-2 gap-3">
          <TextField name="dateFrom" label="Mulai PKL" type="date" defaultValue={data.today} required />
          <TextField name="dateTo" label="Selesai PKL" type="date" required />
        </div>
        <TextField
          name="place"
          label="Tempat PKL"
          maxlength={200}
          placeholder="Contoh: PT Maju Jaya, Bandung"
          hint="Siswa yang tempatnya berbeda bisa disimpan terpisah: centang sebagian, simpan, lalu ulangi."
          required
        />
      </ActionForm>
    {/if}
  </section>

  <section class="flex flex-col gap-2" aria-labelledby="pkl-list">
    <h2 id="pkl-list" class="font-semibold">{data.className ? `PKL siswa kelas ${data.className}` : "PKL terbaru"}</h2>
    <div class="surface overflow-x-auto">
      <Table class="table-stack">
        <TableHeader>
          <TableRow>
            <TableHead>Siswa</TableHead>
            <TableHead>Tanggal</TableHead>
            <TableHead>Tempat PKL</TableHead>
            <TableHead>Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {#if data.internships.length === 0}
            <EmptyRow colSpan={4}>Belum ada catatan PKL.</EmptyRow>
          {/if}
          {#each data.internships as p (p.id)}
            <TableRow data-testid="pkl-row">
              <TableCell>
                <span class="font-medium">{p.student.name}</span>
                <span class="block text-sm text-muted-foreground">{p.student.nis} · {p.student.className}</span>
              </TableCell>
              <TableCell class="whitespace-nowrap">
                {formatLeaveRange(p.dateFrom, p.dateTo)}
                <Badge variant={STATE[p.state].variant} class="ml-1">{STATE[p.state].label}</Badge>
              </TableCell>
              <TableCell class="max-w-xs whitespace-normal max-md:max-w-none">{p.place}</TableCell>
              <!-- Tombol, form, dan pesannya bersusun ke bawah dengan lebar tetap, supaya pertanyaan konfirmasi Hapus terbaca utuh. -->
              <TableCell class="w-72 whitespace-normal max-md:w-auto max-md:pt-1">
                <div class="flex flex-col items-start gap-2">
                  <InternshipEndForm leaveId={p.id} studentName={p.student.name} dateTo={p.dateToIso} />
                  <ConfirmActionButton
                    action="?/cancel"
                    fields={{ leaveId: String(p.id) }}
                    label="Hapus"
                    confirmLabel="Hapus catatan PKL {p.student.name}? Pelajaran di tanggal itu bisa menjadi alpa."
                  />
                </div>
              </TableCell>
            </TableRow>
          {/each}
        </TableBody>
      </Table>
    </div>
  </section>
</div>
