import { PageHeader } from "@/components/page-header";
import { ActionForm } from "@/components/form/action-form";
import { FormSection, TextField } from "@/components/form/fields";
import { requireRole } from "@/lib/dal";
import { getAttentionSettings } from "@/lib/settings";
import { updateAttentionSettings } from "./actions";

export default async function SettingsPage() {
  await requireRole("ADMIN");
  const attention = await getAttentionSettings();
  return (
    <>
      <PageHeader title="Pengaturan" description="Pengaturan yang memengaruhi laporan untuk Guru BK dan wali kelas." />
      <ActionForm action={updateAttentionSettings} submitLabel="Simpan pengaturan">
        <FormSection title="Siswa perlu perhatian">
          <p className="text-sm text-muted-foreground">
            Siswa ditandai &quot;perlu perhatian&quot; di halaman Guru BK dan wali kelas jika alpa <strong>atau</strong> terlambat mencapai
            batas di bawah dalam periode yang ditentukan. Alpa dihitung dari sesi pelajaran yang sudah berakhir, tanpa izin/sakit/dispensasi
            yang disetujui.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField name="alpaMin" label="Batas alpa" type="number" inputMode="numeric" min={1} max={100} defaultValue={attention.alpaMin} hint="kali atau lebih" required />
            <TextField name="lateMin" label="Batas terlambat" type="number" inputMode="numeric" min={1} max={100} defaultValue={attention.lateMin} hint="kali atau lebih" required />
            <TextField name="periodDays" label="Periode (hari)" type="number" inputMode="numeric" min={7} max={180} defaultValue={attention.periodDays} hint="dihitung mundur dari hari ini" required />
          </div>
        </FormSection>
      </ActionForm>
    </>
  );
}
