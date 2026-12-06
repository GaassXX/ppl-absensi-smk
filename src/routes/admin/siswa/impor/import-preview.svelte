<script lang="ts">
  // Pratinjau isi file impor siswa sebelum dikirim (PU-14).
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { ImportParseResult } from "#lib/validation/student-import.js";

  const PREVIEW_ROWS = 50;
  const PREVIEW_ERRORS = 10;

  let { preview }: { preview: ImportParseResult } = $props();

  // "X RPL 1", atau "X RPL 1 (30), X RPL 2 (31)" jika file berisi beberapa kelas.
  const classSummary = $derived.by(() => {
    if (!preview.ok) return "";
    const names = preview.rows.map((r) => r.className);
    const classes = [...new Set(names)];
    return classes.map((c) => (classes.length > 1 ? `${c} (${names.filter((n) => n === c).length})` : c)).join(", ");
  });
</script>

{#if !preview.ok}
  <p class="surface border-destructive/30 bg-destructive/5 p-3 text-base text-destructive" data-testid="import-preview">
    File belum bisa diimpor: {preview.fileError}
  </p>
{:else}
  {@const { rows, errors } = preview}
  <section class="flex flex-col gap-3" aria-label="Pratinjau impor" data-testid="import-preview">
    <p class="text-base font-medium">
      Pratinjau: {rows.length} siswa{rows.length > 0 ? ` ke kelas ${classSummary}` : ""}
      {#if errors.length > 0}<span class="text-destructive"> · {errors.length} baris salah</span>{/if}
    </p>
    {#if errors.length > 0}
      <ul class="surface list-inside list-disc border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        {#each errors.slice(0, PREVIEW_ERRORS) as e (e)}
          <li>{e}</li>
        {/each}
        {#if errors.length > PREVIEW_ERRORS}<li>...dan {errors.length - PREVIEW_ERRORS} kesalahan lainnya.</li>{/if}
        <li class="list-none pt-1 text-muted-foreground">
          Perbaiki file lalu pilih ulang. Jika diimpor sekarang, seluruh impor dibatalkan.
        </li>
      </ul>
    {/if}
    {#if rows.length > 0}
      <div class="surface max-h-80 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead class="w-16">Baris</TableHead>
              <TableHead>NIS</TableHead>
              <TableHead>NISN</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>JK</TableHead>
              <TableHead>Kelas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {#each rows.slice(0, PREVIEW_ROWS) as r (r.line)}
              <TableRow>
                <TableCell class="text-muted-foreground tabular-nums">{r.line}</TableCell>
                <TableCell class="tabular-nums">{r.nis}</TableCell>
                <TableCell class="tabular-nums">{r.nisn ?? "-"}</TableCell>
                <TableCell>{r.name}</TableCell>
                <TableCell>{r.gender ?? "-"}</TableCell>
                <TableCell>{r.className}</TableCell>
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      </div>
    {/if}
    {#if rows.length > PREVIEW_ROWS}
      <p class="text-sm text-muted-foreground">Menampilkan {PREVIEW_ROWS} baris pertama dari {rows.length}.</p>
    {/if}
    <p class="text-sm text-muted-foreground">NIS dan NISN yang sudah terdaftar baru diperiksa saat tombol impor ditekan.</p>
  </section>
{/if}
