<script lang="ts">
  // Tambah beberapa kelas sekaligus (I4-03): pilih tingkat, jurusan, dan jumlah rombel.
  import { untrack } from "svelte";
  import { GRADES, MAX_BULK_CLASSES, classNameFor, classNameKey, gradeLabel } from "#lib/academic.js";
  import { getFormContext } from "#lib/components/form/context.js";
  import { FormSection, SelectField, TextField } from "#lib/components/form/index.js";

  let {
    yearId: initialYear,
    years,
    majors,
    existingByYear,
  }: {
    yearId: number;
    years: { value: number; label: string }[];
    majors: { id: number; code: string; name: string }[];
    /** Nama kelas yang sudah ada per tahun ajaran. */
    existingByYear: Record<number, string[]>;
  } = $props();

  const form = getFormContext();
  // Nilai awal saja, seperti useState di versi React.
  const sent = untrack(() => form.state.values);
  let yearId = $state(Number(sent?.academicYearId ?? untrack(() => initialYear)));
  let grade = $state(sent?.grade ?? "");
  let majorId = $state(sent?.majorId ?? untrack(() => (majors.length === 1 ? String(majors[0].id) : "")));
  let count = $state(sent?.count ?? "1");

  const major = $derived(majors.find((m) => String(m.id) === majorId));
  const n = $derived(Number(count));
  const planned = $derived(
    grade !== "" && major && Number.isInteger(n) && n >= 1 && n <= MAX_BULK_CLASSES
      ? Array.from({ length: n }, (_, i) => classNameFor(Number(grade), major.code, i + 1))
      : null,
  );
  const taken = $derived(new Set((existingByYear[yearId] ?? []).map(classNameKey)));
  const fresh = $derived(planned?.filter((name) => !taken.has(classNameKey(name))) ?? []);
  const skipped = $derived(planned?.filter((name) => taken.has(classNameKey(name))) ?? []);
</script>

<FormSection title="Kelas yang ditambahkan">
  <SelectField
    name="academicYearId"
    label="Tahun ajaran"
    options={years}
    defaultValue={initialYear}
    onChange={(v) => (yearId = Number(v))}
  />
  <div class="grid gap-4 sm:grid-cols-3">
    <SelectField
      name="grade"
      label="Tingkat"
      placeholder="Pilih tingkat"
      options={GRADES.map((g) => ({ value: g, label: gradeLabel(g) }))}
      onChange={(v) => (grade = v)}
    />
    <SelectField
      name="majorId"
      label="Jurusan"
      placeholder="Pilih jurusan"
      options={majors.map((m) => ({ value: m.id, label: `${m.code} - ${m.name}` }))}
      defaultValue={majors.length === 1 ? majors[0].id : undefined}
      onChange={(v) => (majorId = v)}
    />
    <TextField
      name="count"
      label="Jumlah rombel"
      type="number"
      inputmode="numeric"
      min={1}
      max={MAX_BULK_CLASSES}
      defaultValue={1}
      oninput={(e) => (count = e.currentTarget.value)}
      required
    />
  </div>
  <p class="-mt-2 text-sm text-muted-foreground">
    Contoh: tingkat X, jurusan RPL, 3 rombel berarti X RPL 1, X RPL 2, dan X RPL 3.
  </p>
</FormSection>

<section class="surface flex flex-col gap-2 p-5" aria-live="polite" data-testid="bulk-preview">
  <h2 class="font-semibold">Pratinjau</h2>
  {#if !planned}
    <p class="text-muted-foreground">Pilih tingkat, jurusan, dan jumlah rombel untuk melihat kelas yang akan dibuat.</p>
  {:else}
    {#if fresh.length > 0}
      <p>Akan dibuat <strong>{fresh.length} kelas</strong>: {fresh.join(", ")}.</p>
    {:else}
      <p class="text-destructive">Semua kelas ini sudah ada. Tidak ada kelas baru yang akan dibuat.</p>
    {/if}
    {#if skipped.length > 0}
      <p class="text-sm text-muted-foreground">Sudah ada sehingga dilewati: {skipped.join(", ")}.</p>
    {/if}
    <p class="text-sm text-muted-foreground">Wali kelas diatur setelahnya di daftar kelas.</p>
  {/if}
</section>
