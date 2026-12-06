<script lang="ts">
  // Detail siswa untuk Guru BK (src/app/bk/siswa/[id]/page.tsx).
  import CounselingNotes from "#lib/components/attendance/counseling-notes.svelte";
  import PeriodFilter from "#lib/components/attendance/period-filter.svelte";
  import StudentHistory from "#lib/components/attendance/student-history.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ActionForm, SelectField, TextAreaField, TextField } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const STATUS_OPTIONS = [
    { value: "DIPROSES", label: "Dalam proses" },
    { value: "SELESAI", label: "Selesai" },
  ];
</script>

<BackLink href="/bk" label="Perlu perhatian" />
<PageHeader title={data.name} description={data.description} />
<div class="grid gap-8 xl:grid-cols-[1fr_24rem]">
  <div class="flex flex-col gap-4">
    <PeriodFilter from={data.from} to={data.to} />
    <StudentHistory report={data.history} />
  </div>
  <aside class="flex flex-col gap-4">
    <section class="flex flex-col gap-3">
      <h2 class="font-semibold">Catatan tindak lanjut</h2>
      <p class="text-sm text-muted-foreground">Hanya terlihat oleh Guru BK dan wali kelas siswa ini.</p>
      <ActionForm action="?/create" submitLabel="Simpan catatan" class="surface flex flex-col gap-4 p-4">
        <TextField name="date" label="Tanggal" type="date" defaultValue={data.today} max={data.today} required />
        <TextAreaField
          name="note"
          label="Catatan"
          rows={4}
          maxlength={2000}
          placeholder="Contoh: Pemanggilan siswa, alasan sering alpa karena membantu orang tua."
        />
        <SelectField name="status" label="Status" defaultValue="DIPROSES" options={STATUS_OPTIONS} />
      </ActionForm>
    </section>
    <CounselingNotes notes={data.notes} canSetStatus />
  </aside>
</div>
