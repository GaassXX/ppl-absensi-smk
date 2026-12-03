"use client";

// MD-01: form kecil per siswa di daftar hadir untuk absen manual oleh guru.
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { initialFormState, type FormState } from "@/lib/forms";
import { selectClassName } from "@/lib/styles";

export function ManualAttendanceForm({
  action,
  studentName,
  defaultStatus,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  studentName: string;
  defaultStatus: "HADIR" | "TERLAMBAT";
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, initialFormState);

  if (!open) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)} aria-label={`Absen manual ${studentName}`}>
        Absen manual
      </Button>
    );
  }

  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="flex min-w-56 flex-col gap-2" aria-label={`Absen manual ${studentName}`}>
      <select
        name="status"
        defaultValue={state.values?.status ?? defaultStatus}
        aria-label={`Status ${studentName}`}
        className={selectClassName}
      >
        <option value="HADIR">Hadir</option>
        <option value="TERLAMBAT">Terlambat</option>
      </select>
      <Input
        name="reason"
        defaultValue={state.values?.reason}
        placeholder="Alasan, misalnya: HP mati"
        aria-label={`Alasan absen manual ${studentName}`}
        aria-invalid={!!errors.reason}
        maxLength={200}
      />
      {errors.reason && <p className="text-sm text-destructive">{errors.reason[0]}</p>}
      {state.message && !errors.reason && (
        <p className={state.success ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">
          {state.message}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Batal
        </Button>
      </div>
    </form>
  );
}
