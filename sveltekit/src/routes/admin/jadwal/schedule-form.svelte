<script lang="ts" module>
  export type SemesterChoice = { value: number; label: string; yearId: number };
  export type ClassGroup = { label: string; options: { value: number; label: string }[] };

  export type ScheduleFormValues = {
    semesterId?: number;
    classId?: number;
    subjectId?: number;
    teacherId?: number;
    day?: number;
    startTime?: string;
    endTime?: string;
  };
</script>

<script lang="ts">
  // Form jadwal (I4-07): semester, kelas, dan mapel dipilih dari daftar. Kelas mengikuti tahun ajaran
  // semester yang dipilih. Jadwal yang sudah dipakai sesi mengunci semester, kelas, dan mapelnya.
  import { ActionForm } from "#lib/components/form/index.js";
  import ScheduleFields from "./schedule-fields.svelte";

  let {
    action,
    initial,
    semesters,
    classesByYear,
    subjects,
    teachers,
    lessonMinutes,
    locked,
    isEdit = false,
  }: {
    action?: string;
    initial: ScheduleFormValues;
    semesters: SemesterChoice[];
    classesByYear: Record<number, ClassGroup[]>;
    subjects: { value: number; label: string }[];
    teachers: { value: number; label: string }[];
    /** Lama 1 JP dalam menit, dari menu Pengaturan (PU-13). */
    lessonMinutes: number;
    /** Alasan semester, kelas, dan mapel dikunci (jadwal sudah dipakai sesi). */
    locked?: string;
    isEdit?: boolean;
  } = $props();
</script>

<ActionForm {action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah jadwal"}>
  <ScheduleFields {initial} {semesters} {classesByYear} {subjects} {teachers} {lessonMinutes} {locked} />
</ActionForm>
