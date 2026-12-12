<script lang="ts">
  // MD-06: membuat dispensasi untuk beberapa siswa sekaligus dan melihat dispensasi yang sudah dibuat
  // (dispensation-manager.tsx). Dipakai wali kelas (/guru/dispensasi) dan Admin TU (/admin/dispensasi), yang
  // sama-sama punya action `create` dan `cancel` (#lib/server/dispensation.ts).
  import { formatLeaveRange } from "#lib/attendance/labels.js";
  import { EmptyRow } from "#lib/components/data-list/index.js";
  import { ActionForm, ConfirmActionButton, FieldError, TextAreaField, TextField } from "#lib/components/form/index.js";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { DispensationRow } from "#lib/server/dispensation.js";
  import { selectClassName } from "#lib/styles.js";
  import { DISPENSATION_MAX_AHEAD_DAYS, DISPENSATION_MAX_DAYS, LEAVE_MAX_BACKDATE_DAYS } from "#lib/validation/leave.js";

  let {
    basePath,
    classNames,
    className,
    students,
    today,
    dispensations,
    classDispensations,
    homeroomLabel,
    notHomeroomMessage,
    currentUserId,
    isAdmin,
  }: {
    basePath: string;
    classNames: string[];
    className: string | undefined;
    students: { id: number; nis: string; name: string }[];
    today: string;
    dispensations: DispensationRow[];
    /** Untuk wali kelas: semua dispensasi siswa kelasnya, termasuk buatan Admin TU (PU-15). */
    classDispensations?: DispensationRow[] | null;
    /** Nama kelas wali, misalnya "XI RPL 1". */
    homeroomLabel?: string;
    /** Diisi untuk guru yang bukan wali kelas: form diganti penjelasan ini (D-01 revisi). */
    notHomeroomMessage?: string;
    currentUserId: number;
    isAdmin: boolean;
  } = $props();

  // Pembuat atau Admin TU yang bisa membatalkan (aturan di cancelDispensation).
  const canCancel = (d: DispensationRow) => isAdmin || d.createdBy === currentUserId;
  // Wali kelas tidak bisa membatalkan dispensasi buatan guru lain: beri tahu caranya, hanya jika ada.
  const hasOthers = $derived(classDispensations?.some((d) => !canCancel(d)) ?? false);
  // Wali kelas dengan satu kelas: kelasnya sudah terpilih, jadi pilihan kelas tidak perlu ditampilkan.
  const singleClass = $derived(classNames.length === 1 && className !== undefined);
  // Guru: daftar buatan sendiri hanya berisi yang tidak ada di daftar kelas wali, jadi sering kosong.
  const showOwn = $derived(isAdmin || dispensations.length > 0);
  const ownTitle = $derived(
    isAdmin ? "Dispensasi terbaru" : classDispensations ? "Dispensasi lain yang Anda buat" : "Dispensasi yang Anda buat",
  );
</script>

{#snippet dispensationTable(rows: DispensationRow[], showCreator: boolean)}
  <div class="surface overflow-x-auto">
    <!-- Di HP setiap dispensasi menjadi kartu, supaya tombol Batalkan tidak tersembunyi di kanan. -->
    <Table class="table-stack">
      <TableHeader>
        <TableRow>
          <TableHead>Siswa</TableHead>
          <TableHead>Tanggal</TableHead>
          <TableHead>{showCreator ? "Kegiatan dan pembuat" : "Kegiatan"}</TableHead>
          <TableHead>Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#if rows.length === 0}
          <EmptyRow colSpan={4}>Belum ada dispensasi.</EmptyRow>
        {/if}
        {#each rows as d (d.id)}
          <TableRow>
            <!-- Di HP nama dan tanggal masing-masing satu baris: rentang tanggal panjang, jadi kalau sebaris nama siswa
                 terlipat berkali-kali. -->
            <TableCell>
              <span class="font-medium">{d.student.name}</span>
              <span class="block text-sm text-muted-foreground">{d.student.nis} · {d.student.className}</span>
            </TableCell>
            <TableCell class="whitespace-nowrap">{formatLeaveRange(d.dateFrom, d.dateTo)}</TableCell>
            <TableCell class="max-w-xs whitespace-normal max-md:max-w-none">
              {d.reason}
              <!-- Di bawah kegiatan, bukan kolom sendiri, supaya tabel di laptop tidak terlalu lebar. -->
              {#if showCreator}
                <span class="mt-0.5 block text-sm text-muted-foreground">Dibuat oleh {d.createdByName ?? "-"}</span>
              {/if}
            </TableCell>
            <TableCell class={canCancel(d) ? "max-md:pt-1" : "max-md:hidden"}>
              {#if canCancel(d)}
                <ConfirmActionButton
                  action="?/cancel"
                  fields={{ leaveId: String(d.id) }}
                  label="Batalkan"
                  confirmLabel="Batalkan dispensasi ini?"
                />
              {/if}
            </TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </div>
{/snippet}

<div class="flex flex-col gap-6">
  <!-- Permintaan 13 Desember 2026: aturan dispensasi harus jelas, jadi ditulis di halaman ini, bukan hanya di dokumen.
       Angkanya sama dengan pemeriksaan di #lib/server/dispensation.ts. -->
  <section class="surface flex flex-col gap-2 p-4" aria-labelledby="dispensation-rules" data-testid="dispensation-rules">
    <h2 id="dispensation-rules" class="font-semibold">Aturan dispensasi</h2>
    <ul class="flex list-disc flex-col gap-1 pl-5 text-sm">
      <li>
        Untuk siswa yang mengikuti <strong>kegiatan resmi sekolah</strong>, misalnya lomba, OSIS, atau paskibra. Siapkan surat
        tugas atau surat dispensasi dari sekolah sebagai bukti. Siswa PKL tidak memakai dispensasi; Admin TU mencatatnya di menu
        PKL.
      </li>
      <li>
        Dibuat oleh <strong>wali kelas</strong> untuk siswa kelasnya, atau oleh <strong>Admin TU</strong> untuk siswa kelas mana pun.
      </li>
      <li>
        <strong>Langsung berlaku</strong> tanpa persetujuan lagi. Siswa <strong>dihitung hadir</strong>, dan tercatat di kolom
        Dispensasi pada laporan.
      </li>
      <li>
        Boleh dibuat paling cepat {DISPENSATION_MAX_AHEAD_DAYS} hari sebelum kegiatan, dan paling lambat {LEAVE_MAX_BACKDATE_DAYS} hari
        setelah tanggal kegiatan. Satu dispensasi paling lama {DISPENSATION_MAX_DAYS} hari.
      </li>
      <li>Siswa yang sudah punya izin, sakit, atau dispensasi pada tanggal itu dilewati.</li>
      <li>Salah input? Pembuatnya atau Admin TU bisa membatalkan dari daftar di bawah.</li>
    </ul>
  </section>
  {#if notHomeroomMessage}
    <p role="status" class="surface p-4 text-sm" data-testid="not-homeroom">{notHomeroomMessage}</p>
  {:else}
    <section class="surface flex flex-col gap-4 p-4">
      <h2 class="font-semibold">Buat dispensasi</h2>
      {#if !singleClass}
        <form method="get" action={basePath} class="flex flex-wrap items-end gap-2">
          <label class="flex flex-col gap-1 text-sm font-medium">
            Kelas
            <select name="kelas" value={className ?? ""} class="{selectClassName} min-w-40">
              <option value="">Pilih kelas</option>
              {#each classNames as c (c)}
                <option value={c}>{c}</option>
              {/each}
            </select>
          </label>
          <button type="submit" class={buttonVariants({ variant: "outline" })}>Tampilkan siswa</button>
        </form>
      {/if}

      {#if className}
        <ActionForm action="?/create" submitLabel="Simpan dispensasi" class="flex flex-col gap-4">
          <fieldset class="flex flex-col gap-2">
            <legend class="mb-1 text-sm font-medium">Siswa kelas {className}</legend>
            {#if students.length === 0}
              <p class="text-sm text-muted-foreground">Tidak ada siswa aktif di kelas ini.</p>
            {/if}
            <div class="grid gap-1 sm:grid-cols-2">
              {#each students as s (s.id)}
                <!-- min-h-11: seluruh baris mudah disentuh di HP. shrink-0: kotak centang tidak mengecil saat nama
                     siswa panjang dan terlipat. -->
                <label class="flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted md:min-h-0">
                  <input type="checkbox" name="studentIds" value={s.id} class="size-5 shrink-0 accent-primary md:size-4" />
                  <span>{s.name} <span class="font-mono text-sm text-muted-foreground">{s.nis}</span></span>
                </label>
              {/each}
            </div>
            <FieldError name="studentIds" />
            {#if classNames.length > 1}
              <p class="text-sm text-muted-foreground">Ada siswa dari kelas lain? Simpan dulu, lalu pilih kelasnya.</p>
            {/if}
          </fieldset>
          <div class="grid grid-cols-2 gap-3">
            <TextField name="dateFrom" label="Dari tanggal" type="date" defaultValue={today} required />
            <TextField name="dateTo" label="Sampai tanggal" type="date" defaultValue={today} required />
          </div>
          <TextAreaField
            name="reason"
            label="Kegiatan"
            maxlength={500}
            placeholder="Contoh: Lomba LKS tingkat kota, didampingi Bapak Budi."
            hint="Langsung berlaku. Siswa tidak dihitung alpa pada tanggal itu."
          />
        </ActionForm>
      {/if}
    </section>
  {/if}

  {#if classDispensations}
    <section class="flex flex-col gap-2" aria-labelledby="class-dispensations" data-testid="class-dispensations">
      <h2 id="class-dispensations" class="font-semibold">Dispensasi siswa kelas {homeroomLabel}</h2>
      {@render dispensationTable(classDispensations, true)}
      {#if hasOthers}
        <p class="text-sm text-muted-foreground">Jika ada yang keliru, hubungi pembuatnya atau Admin TU.</p>
      {/if}
    </section>
  {/if}

  {#if showOwn}
    <section class="flex flex-col gap-2">
      <h2 class="font-semibold">{ownTitle}</h2>
      {@render dispensationTable(dispensations, isAdmin)}
    </section>
  {/if}
</div>
