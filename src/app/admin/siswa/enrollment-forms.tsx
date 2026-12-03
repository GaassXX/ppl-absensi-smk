"use client";

// Pindah kelas dan keluar/pindah sekolah/lulus (I4-05). Keduanya menampilkan akibatnya sebelum disimpan.
import { ActionForm } from "@/components/form/action-form";
import { SelectField, TextField } from "@/components/form/fields";
import { formatDay } from "@/lib/academic";
import type { FormState } from "@/lib/forms";
import type { ClassChoiceGroup } from "./form-data";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;
type CurrentClass = { name: string; joinedAt: string } | null;

export function MoveClassForm({
  action,
  studentName,
  current,
  groups,
  today,
}: {
  action: Action;
  studentName: string;
  current: CurrentClass;
  groups: ClassChoiceGroup[];
  today: string;
}) {
  const classes = groups.flatMap((g) => g.options);
  return (
    <ActionForm
      action={action}
      submitLabel={current ? "Pindahkan kelas" : "Daftarkan ke kelas"}
      pendingLabel="Memproses..."
      className="surface flex flex-col gap-5 p-5"
      confirm={(formData) => {
        const cls = classes.find((c) => String(c.id) === formData.get("classId"));
        const date = String(formData.get("date") ?? "");
        if (!cls || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null; // biar server yang menunjukkan isian yang kurang
        if (current && date === current.joinedAt) {
          return `Kelas ${studentName} diperbaiki: ${current.name} diganti ${cls.name} sejak ${formatDay(date)}.\nPakai ini hanya jika kelas sebelumnya salah input.`;
        }
        return `Mulai ${formatDay(date, { withWeekday: true })}, ${studentName} terdaftar di ${cls.name}.${
          current ? `\nKehadiran sebelum tanggal itu tetap tercatat di ${current.name}.` : ""
        }`;
      }}
    >
      <SelectField
        name="classId"
        label={current ? "Kelas tujuan" : "Kelas"}
        placeholder="Pilih kelas"
        groups={groups.map((g) => ({ label: g.label, options: g.options.map((c) => ({ value: c.id, label: c.name })) }))}
      />
      <TextField
        name="date"
        label="Mulai tanggal"
        type="date"
        defaultValue={today}
        min={current?.joinedAt}
        hint={
          current
            ? `Hari pertama di kelas baru. Isi ${formatDay(current.joinedAt)} (tanggal masuk ${current.name}) jika kelas sebelumnya salah input.`
            : "Hari pertama siswa mengikuti pelajaran di kelas ini."
        }
        required
      />
    </ActionForm>
  );
}

const EXIT_OPTIONS = [
  { value: "PINDAH", label: "Pindah sekolah" },
  { value: "KELUAR", label: "Keluar" },
  { value: "LULUS", label: "Lulus" },
];

export function ExitForm({ action, studentName, currentClass, today }: { action: Action; studentName: string; currentClass: string | null; today: string }) {
  return (
    <ActionForm
      action={action}
      submitLabel="Simpan status"
      pendingLabel="Memproses..."
      // Form Pindah kelas di halaman yang sama juga punya isian `date`.
      idPrefix="exit"
      className="surface flex flex-col gap-5 p-5"
      confirm={(formData) => {
        const status = EXIT_OPTIONS.find((o) => o.value === formData.get("status"));
        const date = String(formData.get("date") ?? "");
        if (!status || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
        return [
          `${studentName} tercatat ${status.label} dengan hari terakhir ${formatDay(date, { withWeekday: true })}.`,
          currentClass ? `Riwayat kelas ${currentClass} ditutup pada tanggal itu dan akun login dinonaktifkan.` : "Akun login dinonaktifkan.",
          "Riwayat kehadiran tetap tersimpan.",
        ].join("\n");
      }}
    >
      <SelectField name="status" label="Status" placeholder="Pilih status" options={EXIT_OPTIONS} />
      <TextField name="date" label="Hari terakhir di sekolah" type="date" defaultValue={today} hint="Setelah tanggal ini siswa tidak lagi dihitung di daftar hadir." required />
    </ActionForm>
  );
}
