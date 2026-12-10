<script lang="ts">
  import { DropdownMenu } from "bits-ui";
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import Layers from "@lucide/svelte/icons/layers";
  import Plus from "@lucide/svelte/icons/plus";
  import Tags from "@lucide/svelte/icons/tags";
  import { formatDay, gradeLabel } from "#lib/academic.js";
  import { EditLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";
  import HomeroomForm from "./homeroom-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if !data.year}
  <PageHeader title="Kelas" />
  <p class="surface p-5 text-base">
    Belum ada tahun ajaran. Kelas disusun per tahun ajaran, jadi
    <a href="/admin/tahun-ajaran/baru" class="font-medium text-primary underline underline-offset-4">tambahkan tahun ajaran</a>
    lebih dulu.
  </p>
{:else}
  {@const year = data.year}
  <PageHeader title="Kelas">
    {#snippet description()}
      Tahun ajaran <strong>{year.name}</strong>{data.isCurrent ? " (berjalan)" : ""} · {data.classCount} kelas · {data.totalStudents}
      siswa{data.countDate !== data.today ? ` per ${formatDay(data.countDate)}` : ""}
    {/snippet}
    {#snippet action()}
      <div class="flex flex-wrap items-center gap-2">
        <a href="/admin/kelas/jurusan" class={buttonVariants({ variant: "outline" })}>
          <Tags aria-hidden="true" />
          Jurusan ({data.majorCount})
        </a>
        <a href="/admin/kelas/kenaikan" class={buttonVariants({ variant: "outline" })}>
          <ArrowUpRight aria-hidden="true" />
          Kenaikan kelas
        </a>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger class={buttonVariants()}>
            <Plus aria-hidden="true" />
            Tambah
            <ChevronDown class="size-4" aria-hidden="true" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              class="z-50 min-w-52 rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg outline-none"
            >
              <DropdownMenu.Item>
                {#snippet child({ props })}
                  <a
                    {...props}
                    href="/admin/kelas/baru?tahun={year.id}"
                    class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium outline-none hover:bg-muted focus:bg-muted"
                  >
                    <Plus class="size-4 text-muted-foreground" aria-hidden="true" />
                    Tambah kelas
                  </a>
                {/snippet}
              </DropdownMenu.Item>
              <DropdownMenu.Item>
                {#snippet child({ props })}
                  <a
                    {...props}
                    href="/admin/kelas/tambah-banyak?tahun={year.id}"
                    class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium outline-none hover:bg-muted focus:bg-muted"
                  >
                    <Layers class="size-4 text-muted-foreground" aria-hidden="true" />
                    Tambah beberapa kelas
                  </a>
                {/snippet}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    {/snippet}
  </PageHeader>

  {#if data.years.length > 1}
    <form method="get" class="mb-6 flex flex-wrap items-end gap-2">
      <label class="flex flex-col gap-1 text-sm font-medium">
        Tahun ajaran
        <select name="tahun" value={String(year.id)} class={cn(selectClassName, "w-auto min-w-40")}>
          {#each data.years as y (y.id)}
            <option value={String(y.id)}>{y.label}</option>
          {/each}
        </select>
      </label>
      <button type="submit" class={buttonVariants({ variant: "outline" })}>Tampilkan</button>
    </form>
  {/if}

  {#if data.withoutHomeroom > 0 && data.classCount > 0}
    <p class="mb-4 rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm" role="status">
      <strong>{data.withoutHomeroom} kelas</strong> belum punya wali kelas. Izin/sakit siswa kelas itu dikonfirmasi oleh Admin TU sampai
      wali kelas diatur.
    </p>
  {/if}

  {#if data.classCount === 0}
    <section class="surface flex flex-col items-start gap-4 p-6" data-testid="classes-empty">
      <div>
        <h2 class="text-lg font-semibold">Belum ada kelas untuk tahun ajaran {year.name}</h2>
        <p class="text-muted-foreground">
          {data.majorCount === 0
            ? "Tambahkan jurusan lebih dulu, lalu buat kelasnya."
            : "Buat semua rombel satu tingkat sekaligus, atau satu per satu."}
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        {#if data.majorCount === 0}
          <a href="/admin/kelas/jurusan" class={buttonVariants()}>
            <Plus aria-hidden="true" />
            Tambah jurusan
          </a>
        {:else}
          <a href="/admin/kelas/tambah-banyak?tahun={year.id}" class={buttonVariants()}>
            <Layers aria-hidden="true" />
            Tambah beberapa kelas
          </a>
          <a href="/admin/kelas/baru?tahun={year.id}" class={buttonVariants({ variant: "outline" })}>
            <Plus aria-hidden="true" />
            Tambah satu kelas
          </a>
        {/if}
      </div>
      {#if data.copySource}
        {@const source = data.copySource}
        <div class="flex flex-col gap-2 border-t pt-4">
          <p>
            Atau salin daftar kelas dari tahun ajaran <strong>{source.name}</strong> ({source.count} kelas). Siswa dan wali kelas tidak
            ikut disalin.
          </p>
          <ConfirmActionButton
            action="?/copy"
            fields={{ targetYearId: String(year.id), sourceYearId: String(source.id) }}
            label="Salin {source.count} kelas dari {source.name}"
            confirmLabel="Buat {source.count} kelas di {year.name} dengan nama yang sama seperti {source.name}?"
            variant="outline"
          />
        </div>
      {/if}
    </section>
  {:else}
    <div class="flex flex-col gap-8">
      {#each data.grades as g (g.grade)}
        <section class="flex flex-col gap-3" aria-labelledby="grade-{g.grade}">
          <h2 id="grade-{g.grade}" class="text-lg font-semibold">
            Kelas {gradeLabel(g.grade)}
            <span class="text-base font-normal text-muted-foreground">· {g.rows.length} kelas · {g.students} siswa</span>
          </h2>
          <div class="surface overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kelas</TableHead>
                  <TableHead>Jurusan</TableHead>
                  <TableHead class="text-right">Siswa</TableHead>
                  <TableHead>Wali kelas</TableHead>
                  <TableHead class="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {#each g.rows as c (c.id)}
                  <TableRow>
                    <TableCell>
                      <span class="text-base font-semibold">{c.name}</span>
                      <span class="block text-sm text-muted-foreground">{c.scheduleCount} jadwal</span>
                    </TableCell>
                    <TableCell>{c.major.code}</TableCell>
                    <TableCell class="text-right tabular-nums">
                      {#if data.isCurrent && c.studentCount > 0}
                        <a
                          href="/admin/siswa?kelas={encodeURIComponent(c.name)}"
                          class="underline underline-offset-4 hover:text-primary"
                        >
                          {c.studentCount}
                        </a>
                      {:else}
                        {c.studentCount}
                      {/if}
                    </TableCell>
                    <TableCell>
                      <HomeroomForm
                        classId={c.id}
                        className={c.name}
                        teacherId={c.homeroomTeacher?.id ?? null}
                        options={data.teachers}
                      />
                      {#if c.homeroomTeacher && !c.homeroomTeacher.user.isActive}
                        <Badge variant="destructive" class="mt-1">{c.homeroomTeacher.name} nonaktif, pilih wali kelas baru</Badge>
                      {/if}
                    </TableCell>
                    <TableCell class="text-right"><EditLink href="/admin/kelas/{c.id}" /></TableCell>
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
