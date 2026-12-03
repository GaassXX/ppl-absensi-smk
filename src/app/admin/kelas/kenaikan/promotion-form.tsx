"use client";

// Form kenaikan satu kelas (I4-06): semua siswa tercentang naik; yang dilepas centangnya
// dipilihkan kelas setingkat di tahun ajaran tujuan. Ringkasan diperbarui saat isian berubah.
import { useState } from "react";
import { ActionForm } from "@/components/form/action-form";
import { FieldError, SelectField, type SelectOption } from "@/components/form/fields";
import { Badge } from "@/components/ui/badge";
import type { FormState } from "@/lib/forms";
import { promotionSummary } from "@/lib/promotion";
import { selectClassName } from "@/lib/styles";

export type PromotionFormStudent = { id: number; name: string; nis: string };

const LIST_LIMIT = 5;

export function PromotionForm({
  action,
  sourceName,
  targetYearName,
  targetOptions,
  canGraduate,
  defaultTarget,
  repeatOptions,
  defaultRepeat,
  students,
  closeOn,
  startOn,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  sourceName: string;
  targetYearName: string;
  targetOptions: SelectOption[];
  canGraduate: boolean;
  /** "LULUS", id kelas, atau "" jika belum ada usulan. */
  defaultTarget: string;
  repeatOptions: SelectOption[];
  defaultRepeat: number | null;
  students: PromotionFormStudent[];
  closeOn: string;
  startOn: string;
}) {
  const [target, setTarget] = useState(defaultTarget);
  const [stay, setStay] = useState<Set<number>>(() => new Set());
  const graduating = target === "LULUS";
  const targetName = graduating ? null : (targetOptions.find((o) => String(o.value) === target)?.label ?? null);
  const promoted = students.length - stay.size;
  const summary = target ? promotionSummary(sourceName, targetName, promoted, stay.size) : "Pilih kelas tujuan lebih dulu.";
  // Lulus semua: tidak ada kelas baru yang perlu disebut.
  const datesNote =
    graduating && stay.size === 0
      ? `Siswa tetap tercatat di ${sourceName} sampai ${closeOn}.`
      : `Kelas ${sourceName} untuk siswa ini berakhir ${closeOn}; kelas barunya berlaku mulai ${startOn}.`;
  const repeatName = (formData: FormData, id: number) =>
    repeatOptions.find((o) => String(o.value) === formData.get(`tinggal_${id}`))?.label ?? "kelas yang belum dipilih";

  const toggle = (id: number, promote: boolean) =>
    setStay((prev) => {
      const next = new Set(prev);
      if (promote) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <ActionForm
      action={action}
      submitLabel={`Simpan kenaikan ${sourceName}`}
      className="flex max-w-3xl flex-col gap-5"
      confirm={(formData) => {
        if (!target) return null;
        const stayers = students.filter((s) => stay.has(s.id));
        const lines = [`Simpan kenaikan ${sourceName} ke tahun ajaran ${targetYearName}?`];
        if (promoted > 0) lines.push(graduating ? `• ${promoted} siswa lulus. Akun login mereka dinonaktifkan.` : `• ${promoted} siswa naik ke ${targetName}.`);
        for (const s of stayers.slice(0, LIST_LIMIT)) lines.push(`• ${s.name} tinggal di ${repeatName(formData, s.id)}.`);
        if (stayers.length > LIST_LIMIT) lines.push(`• dan ${stayers.length - LIST_LIMIT} siswa lain tinggal kelas.`);
        lines.push(datesNote);
        return lines.join("\n");
      }}
    >
      <SelectField
        name="target"
        label="Kelas tujuan untuk siswa yang naik"
        placeholder={defaultTarget ? undefined : "Pilih kelas tujuan"}
        defaultValue={defaultTarget}
        options={[...(canGraduate ? [{ value: "LULUS", label: "Lulus (tidak ada kelas tujuan)" }] : []), ...targetOptions]}
        onChange={setTarget}
        hint="Usulan otomatis: tingkat berikutnya dengan jurusan dan nomor rombel yang sama."
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-base font-semibold">
          Siswa {sourceName} ({students.length})
        </legend>
        <p className="text-sm text-muted-foreground">
          Semua siswa tercentang {graduating ? "lulus" : "naik"}. Lepas centang siswa yang tinggal kelas, lalu pilih kelasnya di tahun ajaran{" "}
          {targetYearName}.
        </p>
        <ul className="surface divide-y" data-testid="promotion-students">
          {students.map((s) => {
            const staying = stay.has(s.id);
            return (
              <li key={s.id} className="flex flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
                <input type="hidden" name="students" value={s.id} />
                <label className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    name="naik"
                    value={s.id}
                    checked={!staying}
                    onChange={(e) => toggle(s.id, e.target.checked)}
                    className="size-5 shrink-0 accent-primary"
                  />
                  <span>
                    <span className="sr-only">{graduating ? "Lulus" : "Naik"}: </span>
                    <span className="font-medium">{s.name}</span> <span className="text-sm text-muted-foreground">NIS {s.nis}</span>
                  </span>
                </label>
                {staying ? (
                  <div className="flex flex-col gap-1 pl-8 sm:items-end sm:pl-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="warning">Tinggal kelas</Badge>
                      <label htmlFor={`tinggal_${s.id}`} className="sr-only">
                        Kelas {s.name} di tahun ajaran {targetYearName}
                      </label>
                      {repeatOptions.length === 0 ? (
                        <span className="text-sm text-destructive">Belum ada kelas setingkat di {targetYearName}. Tambahkan kelasnya dulu.</span>
                      ) : (
                        <select
                          id={`tinggal_${s.id}`}
                          name={`tinggal_${s.id}`}
                          defaultValue={defaultRepeat ?? undefined}
                          className={`${selectClassName} w-auto min-w-36`}
                        >
                          {repeatOptions.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <FieldError name={`tinggal_${s.id}`} />
                  </div>
                ) : (
                  <span className="pl-8 text-sm text-muted-foreground sm:pl-0">
                    {graduating ? "Lulus" : targetName ? `Naik ke ${targetName}` : "Naik"}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="rounded-lg border bg-muted/40 p-4" aria-live="polite" data-testid="promotion-preview">
        <p className="text-base font-semibold">{summary}</p>
        <p className="text-sm text-muted-foreground">{datesNote} Rekap tahun ajaran ini tidak berubah.</p>
      </div>
    </ActionForm>
  );
}
