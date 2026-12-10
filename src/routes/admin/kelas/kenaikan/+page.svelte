<script lang="ts">
  import CalendarPlus from "@lucide/svelte/icons/calendar-plus";
  import { formatDay, GRADES, gradeLabel } from "#lib/academic.js";
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#snippet addYear()}
  <a href="/admin/tahun-ajaran/baru" class={buttonVariants({ variant: "outline" })}>
    <CalendarPlus aria-hidden="true" />
    Tambah tahun ajaran {data.nextName}
  </a>
{/snippet}

{#snippet yearSelect(name: string, label: string, value: number)}
  <label class="flex flex-col gap-1 text-sm font-medium">
    {label}
    <select {name} value={String(value)} class={cn(selectClassName, "w-auto min-w-40")}>
      {#each data.years as y (y.id)}
        <option value={String(y.id)}>{y.label}</option>
      {/each}
    </select>
  </label>
{/snippet}

<BackLink href="/admin/kelas" label="Kelas" />
<PageHeader
  title="Kenaikan Kelas"
  description="Setelah rapor dibagikan, pindahkan siswa ke kelas tahun ajaran berikutnya. Kerjakan per kelas; siswa kelas XII diproses sebagai lulus."
/>

{#if !data.pair}
  <section class="surface flex flex-col items-start gap-3 p-6">
    <h2 class="text-lg font-semibold">Tahun ajaran tujuan belum ada</h2>
    <p>
      Kenaikan kelas memindahkan siswa dari tahun ajaran {data.currentName ?? "berjalan"} ke tahun ajaran {data.nextName}.
      Tambahkan tahun ajaran {data.nextName} lebih dulu, lalu salin daftar kelasnya.
    </p>
    {@render addYear()}
  </section>
{:else}
  {@const { source, target, overview } = data.pair}
  <form method="get" class="mb-4 flex flex-wrap items-end gap-3">
    {@render yearSelect("dari", "Dari tahun ajaran", source.id)}
    {@render yearSelect("ke", "Ke tahun ajaran", target.id)}
    <button type="submit" class={buttonVariants({ variant: "outline" })}>Tampilkan</button>
  </form>

  {#if data.pair.nextMissing}
    <p class="mb-4 flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
      Tahun ajaran {data.nextName} belum dibuat. Untuk kenaikan dari {data.currentName}, tambahkan dulu tahun ajarannya.
      {@render addYear()}
    </p>
  {/if}

  {#if data.pair.invalid || !overview}
    <p class="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
      Tahun ajaran tujuan harus dimulai setelah tahun ajaran {source.name} berakhir ({formatDay(source.endDate)}).
    </p>
  {:else if overview.sourceClassCount === 0}
    <p class="surface p-5">Tahun ajaran {source.name} belum punya kelas, jadi tidak ada siswa yang perlu dinaikkan.</p>
  {:else if overview.targetClassCount === 0}
    <section class="surface flex flex-col items-start gap-3 p-6" data-testid="promotion-no-target-classes">
      <h2 class="text-lg font-semibold">Tahun ajaran {target.name} belum punya kelas</h2>
      <p>
        Salin daftar kelas dari {source.name} lebih dulu ({overview.sourceClassCount} kelas). Siswa dan wali kelas tidak ikut disalin;
        siswa dipindahkan lewat halaman ini setelahnya.
      </p>
      <ConfirmActionButton
        action="?/copy"
        fields={{ targetYearId: String(target.id), sourceYearId: String(source.id) }}
        label="Salin {overview.sourceClassCount} kelas dari {source.name}"
        confirmLabel="Buat {overview.sourceClassCount} kelas di {target.name} dengan nama yang sama seperti {source.name}?"
        variant="default"
      />
    </section>
  {:else}
    {@const rows = overview.rows}
    {@const withStudents = rows.filter((r) => r.studentCount > 0)}
    {@const done = withStudents.filter((r) => r.counts.pending === 0).length}
    {@const pendingStudents = rows.reduce((sum, r) => sum + r.counts.pending, 0)}
    <div class="flex flex-col gap-6">
      <div class="surface flex flex-col gap-1 p-4" data-testid="promotion-progress">
        <p class="text-base">
          <!-- Spasi di awal blok {#if} dan {:else} dibuang Svelte. Kedua cabang diawali " ·", jadi spasinya ditulis sebelum {#if}. -->
          <strong>{done} dari {withStudents.length} kelas</strong> sudah diproses {#if pendingStudents > 0}·
            <strong>{pendingStudents} siswa</strong> belum diproses{:else}· semua siswa sudah diproses{/if}.
        </p>
        <p class="text-sm text-muted-foreground">
          Riwayat kelas lama ditutup pada {formatDay(source.endDate)}. Kelas baru berlaku mulai {formatDay(target.startDate)},
          jadi rekap tahun ini tidak berubah.
        </p>
      </div>

      {#each GRADES.filter((g) => rows.some((r) => r.grade === g)) as grade (grade)}
        <section class="flex flex-col gap-3" aria-labelledby="promo-grade-{grade}">
          <h2 id="promo-grade-{grade}" class="text-lg font-semibold">Kelas {gradeLabel(grade)}</h2>
          <div class="surface overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kelas asal</TableHead>
                  <TableHead class="text-right">Siswa</TableHead>
                  <TableHead>Usulan tujuan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead class="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {#each rows.filter((r) => r.grade === grade) as r (r.id)}
                  {@const { counts } = r}
                  {@const parts = [
                    counts.promoted && `${counts.promoted} naik`,
                    counts.graduated && `${counts.graduated} lulus`,
                    counts.repeated && `${counts.repeated} tinggal kelas`,
                  ].filter(Boolean)}
                  <TableRow data-testid="promotion-row-{r.name}">
                    <TableCell class="text-base font-semibold">{r.name}</TableCell>
                    <TableCell class="text-right tabular-nums">{r.studentCount}</TableCell>
                    <TableCell>
                      {#if r.missingName}
                        <span class="text-sm">{r.missingName} belum ada; pilih kelas lain atau tambahkan dulu</span>
                      {:else}
                        {r.proposal}
                      {/if}
                    </TableCell>
                    <TableCell>
                      {#if r.studentCount === 0}
                        <span class="text-sm text-muted-foreground">Tidak ada siswa</span>
                      {:else if counts.pending === r.studentCount}
                        <Badge variant="secondary">Belum diproses</Badge>
                      {:else}
                        <div class="flex flex-col items-start gap-1">
                          {#if counts.pending > 0}
                            <Badge variant="warning">{counts.pending} siswa belum diproses</Badge>
                          {:else}
                            <Badge variant="success">Selesai</Badge>
                          {/if}
                          {#if parts.length > 0}<span class="text-sm text-muted-foreground">{parts.join(" · ")}</span>{/if}
                        </div>
                      {/if}
                    </TableCell>
                    <TableCell class="text-right">
                      {#if r.studentCount > 0}
                        <a
                          href="/admin/kelas/kenaikan/{r.id}?ke={target.id}"
                          class={buttonVariants({
                            variant: counts.pending > 0 ? "default" : "outline",
                            size: "sm",
                          })}
                        >
                          {counts.pending > 0 ? "Proses" : "Lihat"}
                          <span class="sr-only"> {r.name}</span>
                        </a>
                      {/if}
                    </TableCell>
                  </TableRow>
                {/each}
              </TableBody>
            </Table>
          </div>
        </section>
      {/each}
    </div>
  {/if}
{/if}
