<script lang="ts">
  // MD-06: membuat dispensasi untuk beberapa siswa sekaligus dan melihat dispensasi yang sudah dibuat
  // (dispensation-manager.tsx). Dipakai guru (/guru/dispensasi) dan Admin TU (/admin/dispensasi), yang sama-sama
  // punya action `create` dan `cancel` (#lib/server/dispensation.ts).
  import { formatLeaveRange } from "#lib/attendance/labels.js";
  import { EmptyRow } from "#lib/components/data-list/index.js";
  import { ActionForm, ConfirmActionButton, FieldError, TextAreaField, TextField } from "#lib/components/form/index.js";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { DispensationRow } from "#lib/server/dispensation.js";
  import { selectClassName } from "#lib/styles.js";

  let {
    basePath,
    classNames,
    className,
    students,
    today,
    dispensations,
    classDispensations,
    homeroomLabel,
    currentUserId,
    isAdmin,
  }: {
    basePath: string;
    classNames: string[];
    className: string | undefined;
    students: { id: number; nis: string; name: string }[];
    today: string;
    dispensations: DispensationRow[];
    /** Untuk wali kelas: semua dispensasi siswa kelasnya, dari guru mana pun (PU-15). */
    classDispensations?: DispensationRow[] | null;
    /** Nama kelas wali, misalnya "XI RPL 1". */
    homeroomLabel?: string;
    currentUserId: number;
    isAdmin: boolean;
  } = $props();

  // Pembuat atau Admin TU yang bisa membatalkan (aturan di cancelDispensation).
  const canCancel = (d: DispensationRow) => isAdmin || d.createdBy === currentUserId;
  // Wali kelas tidak bisa membatalkan dispensasi buatan guru lain: beri tahu caranya, hanya jika ada.
  const hasOthers = $derived(classDispensations?.some((d) => !canCancel(d)) ?? false);
</script>

{#snippet dispensationTable(rows: DispensationRow[], showCreator: boolean)}
  <div class="surface overflow-x-auto">
    <Table>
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
            <TableCell>
              <span class="font-medium">{d.student.name}</span>
              <span class="block text-sm text-muted-foreground">{d.student.nis} · {d.student.className}</span>
            </TableCell>
            <TableCell class="whitespace-nowrap">{formatLeaveRange(d.dateFrom, d.dateTo)}</TableCell>
            <TableCell class="max-w-xs whitespace-normal">
              {d.reason}
              <!-- Di bawah kegiatan, bukan kolom sendiri, agar tetap terlihat di layar HP tanpa digeser. -->
              {#if showCreator}
                <span class="mt-0.5 block text-sm text-muted-foreground">Dibuat oleh {d.createdByName ?? "-"}</span>
              {/if}
            </TableCell>
            <TableCell>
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
  <section class="surface flex flex-col gap-4 p-4">
    <h2 class="font-semibold">Buat dispensasi</h2>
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
      <button type="submit" class={legacyButtonVariants({ variant: "outline" })}>Tampilkan siswa</button>
    </form>

    {#if className}
      <ActionForm action="?/create" submitLabel="Simpan dispensasi" class="flex flex-col gap-4">
        <fieldset class="flex flex-col gap-2">
          <legend class="mb-1 text-sm font-medium">Siswa kelas {className}</legend>
          {#if students.length === 0}
            <p class="text-sm text-muted-foreground">Tidak ada siswa aktif di kelas ini.</p>
          {/if}
          <div class="grid gap-1 sm:grid-cols-2">
            {#each students as s (s.id)}
              <label class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                <input type="checkbox" name="studentIds" value={s.id} class="size-4 accent-primary" />
                <span>{s.name} <span class="font-mono text-sm text-muted-foreground">{s.nis}</span></span>
              </label>
            {/each}
          </div>
          <FieldError name="studentIds" />
          <p class="text-sm text-muted-foreground">Ada siswa dari kelas lain? Simpan dulu, lalu pilih kelasnya.</p>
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

  {#if classDispensations}
    <section class="flex flex-col gap-2" aria-labelledby="class-dispensations" data-testid="class-dispensations">
      <h2 id="class-dispensations" class="font-semibold">Dispensasi siswa kelas {homeroomLabel}</h2>
      {@render dispensationTable(classDispensations, true)}
      {#if hasOthers}
        <p class="text-sm text-muted-foreground">Jika ada yang keliru, hubungi pembuatnya atau Admin TU.</p>
      {/if}
    </section>
  {/if}

  <section class="flex flex-col gap-2">
    <h2 class="font-semibold">{isAdmin ? "Dispensasi terbaru" : "Dispensasi yang Anda buat"}</h2>
    {@render dispensationTable(dispensations, isAdmin)}
  </section>
</div>
