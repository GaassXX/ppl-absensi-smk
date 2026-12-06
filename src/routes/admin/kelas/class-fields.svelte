<script lang="ts">
  import { untrack } from "svelte";
  import { GRADES, classNameFor, gradeLabel } from "#lib/academic.js";
  import { fieldId, getFormContext } from "#lib/components/form/context.js";
  import { FormSection, SelectField, TextField } from "#lib/components/form/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import { Label } from "#lib/components/ui/label/index.js";
  import type { ClassFormData, ClassFormValues } from "./class-form.svelte";

  let { initial, data, lockYear }: { initial: ClassFormValues; data: ClassFormData; lockYear?: string } = $props();

  const form = getFormContext();
  // Nilai awal saja, seperti useState di versi React: isian yang dikirim jika form sebelumnya gagal,
  // selain itu data kelas. Setelah itu nilainya diubah oleh pilihan pengguna.
  const sent = untrack(() => form.state.values);
  const start = untrack(() => initial);
  let yearId = $state(Number(sent?.academicYearId ?? start.academicYearId));
  let grade = $state(sent?.grade ?? (start.grade ? String(start.grade) : ""));
  let majorId = $state(sent?.majorId ?? (start.majorId ? String(start.majorId) : ""));
  let section = $state(sent?.section ?? String(start.section));
  let teacherId = $state(sent?.homeroomTeacherId ?? (start.homeroomTeacherId ? String(start.homeroomTeacherId) : ""));

  function autoName(g: string, m: string, s: string) {
    const major = data.majors.find((x) => String(x.id) === m);
    return g && major && /^\d+$/.test(s) && Number(s) > 0 ? classNameFor(Number(g), major.code, Number(s)) : "";
  }
  let name = $state(sent?.name ?? start.name);
  // Nama mengikuti pilihan selama admin belum mengetik nama sendiri.
  let customName = $state(untrack(() => name !== "" && name !== autoName(grade, majorId, section)));
  function update() {
    if (!customName) name = autoName(grade, majorId, section);
  }

  const nameId = $derived(fieldId(form, "name"));
  const nameError = $derived(form.state.fieldErrors?.name?.[0]);
  const otherClasses = $derived(teacherId ? (data.homeroomsByYear[yearId]?.[Number(teacherId)] ?? []) : []);
  const teacherName = $derived(data.teachers.find((t) => String(t.value) === teacherId)?.label.replace(/ \(.*\)$/, ""));
</script>

<FormSection title="Kelas">
  {#if lockYear}
    <input type="hidden" name="academicYearId" value={initial.academicYearId} />
    <SelectField
      name="academicYearIdShown"
      label="Tahun ajaran"
      options={data.years}
      defaultValue={initial.academicYearId}
      disabled
      hint={lockYear}
    />
  {:else}
    <SelectField
      name="academicYearId"
      label="Tahun ajaran"
      options={data.years}
      defaultValue={initial.academicYearId}
      onChange={(v) => (yearId = Number(v))}
    />
  {/if}
  <div class="grid gap-4 sm:grid-cols-3">
    <SelectField
      name="grade"
      label="Tingkat"
      placeholder="Pilih tingkat"
      options={GRADES.map((g) => ({ value: g, label: gradeLabel(g) }))}
      defaultValue={initial.grade}
      onChange={(v) => {
        grade = v;
        update();
      }}
    />
    <SelectField
      name="majorId"
      label="Jurusan"
      placeholder="Pilih jurusan"
      options={data.majors.map((m) => ({ value: m.id, label: `${m.code} - ${m.name}` }))}
      defaultValue={initial.majorId}
      onChange={(v) => {
        majorId = v;
        update();
      }}
    />
    <TextField
      name="section"
      label="Nomor rombel"
      type="number"
      inputmode="numeric"
      min={1}
      max={99}
      defaultValue={initial.section}
      oninput={(e) => {
        section = e.currentTarget.value;
        update();
      }}
      required
    />
  </div>
  <div class="flex flex-col gap-2">
    <Label for={nameId}>Nama kelas</Label>
    <Input
      id={nameId}
      name="name"
      bind:value={name}
      oninput={(e) => (customName = e.currentTarget.value !== "" && e.currentTarget.value !== autoName(grade, majorId, section))}
      aria-invalid={!!nameError}
      aria-describedby={nameError ? `${nameId}-error` : `${nameId}-hint`}
      placeholder="Contoh: XI RPL 1"
      maxlength={30}
      required
    />
    {#if nameError}
      <p id="{nameId}-error" class="text-sm text-destructive">{nameError}</p>
    {:else}
      <p id="{nameId}-hint" class="text-sm text-muted-foreground">
        {#if customName}
          Nama diketik sendiri.
          <button
            type="button"
            class="font-medium text-primary underline underline-offset-4"
            onclick={() => {
              customName = false;
              name = autoName(grade, majorId, section);
            }}
          >
            Kembalikan ke nama otomatis
          </button>
        {:else}
          Terisi otomatis dari tingkat, jurusan, dan nomor rombel. Boleh diubah.
        {/if}
      </p>
    {/if}
  </div>
</FormSection>

<FormSection title="Wali kelas">
  <SelectField
    name="homeroomTeacherId"
    label="Wali kelas"
    placeholder="Belum ada wali kelas"
    options={data.teachers}
    defaultValue={initial.homeroomTeacherId}
    onChange={(v) => (teacherId = v)}
    hint={otherClasses.length > 0
      ? `${teacherName} sudah menjadi wali kelas ${otherClasses.join(", ")} di tahun ajaran ini. Satu guru boleh mewalikan lebih dari satu kelas.`
      : "Wali kelas melihat rekap kehadiran kelasnya dan mengonfirmasi izin/sakit siswa. Bisa diatur nanti."}
  />
</FormSection>
