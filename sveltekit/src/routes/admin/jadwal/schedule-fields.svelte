<script lang="ts">
  import { untrack } from "svelte";
  import { getFormContext } from "#lib/components/form/context.js";
  import { FormSection, SelectField } from "#lib/components/form/index.js";
  import { DAY_LABELS } from "#lib/schedule-time.js";
  import type { ClassGroup, ScheduleFormValues, SemesterChoice } from "./schedule-form.svelte";
  import ScheduleTimeFields from "./schedule-time-fields.svelte";

  const DAY_OPTIONS = Object.entries(DAY_LABELS).map(([value, label]) => ({ value, label }));

  let {
    initial,
    semesters,
    classesByYear,
    subjects,
    teachers,
    lessonMinutes,
    locked,
  }: {
    initial: ScheduleFormValues;
    semesters: SemesterChoice[];
    classesByYear: Record<number, ClassGroup[]>;
    subjects: { value: number; label: string }[];
    teachers: { value: number; label: string }[];
    lessonMinutes: number;
    locked?: string;
  } = $props();

  const form = getFormContext();
  let semesterId = $state(untrack(() => form.state.values?.semesterId ?? (initial.semesterId ? String(initial.semesterId) : "")));
  const yearId = $derived(semesters.find((s) => String(s.value) === semesterId)?.yearId);
  const classGroups = $derived(yearId ? (classesByYear[yearId] ?? []) : []);
</script>

<FormSection title="Pelajaran">
  {#if locked}
    <input type="hidden" name="semesterId" value={initial.semesterId} />
    <input type="hidden" name="classId" value={initial.classId} />
    <input type="hidden" name="subjectId" value={initial.subjectId} />
    <p class="rounded-lg bg-muted p-3 text-sm">{locked}</p>
  {/if}
  <SelectField
    name={locked ? "semesterIdShown" : "semesterId"}
    label="Semester"
    placeholder="Pilih semester"
    options={semesters}
    defaultValue={initial.semesterId}
    disabled={!!locked}
    onChange={(v) => (semesterId = v)}
  />
  <!-- Pilihan kelas kembali kosong saat semester diganti ke tahun ajaran lain. -->
  {#key yearId}
    <SelectField
      name={locked ? "classIdShown" : "classId"}
      label="Kelas"
      placeholder={classGroups.length ? "Pilih kelas" : "Belum ada kelas di tahun ajaran ini"}
      groups={classGroups}
      defaultValue={initial.classId}
      disabled={!!locked}
      hint={!locked && yearId && classGroups.length === 0 ? "Tambahkan kelas untuk tahun ajaran ini di menu Kelas." : undefined}
    />
  {/key}
  <SelectField
    name={locked ? "subjectIdShown" : "subjectId"}
    label="Mata pelajaran"
    placeholder="Pilih mata pelajaran"
    options={subjects}
    defaultValue={initial.subjectId}
    disabled={!!locked}
    hint={locked ? undefined : "Mapel baru ditambahkan di menu Mapel."}
  />
  <SelectField
    name="teacherId"
    label="Guru"
    placeholder="Pilih guru"
    options={teachers}
    defaultValue={initial.teacherId}
    hint="Hanya guru dengan akun aktif yang bisa dipilih."
  />
</FormSection>
<FormSection title="Waktu">
  <SelectField name="day" label="Hari" placeholder="Pilih hari" options={DAY_OPTIONS} defaultValue={initial.day} />
  <ScheduleTimeFields defaultStart={initial.startTime} defaultEnd={initial.endTime} {lessonMinutes} />
</FormSection>
