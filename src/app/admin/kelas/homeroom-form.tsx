"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { initialFormState, type FormState } from "@/lib/forms";
import { selectClassName } from "@/lib/styles";

/** Pilihan wali kelas untuk satu kelas, langsung di daftar kelas (I4-03). */
export function HomeroomForm({
  action,
  className,
  teacherId,
  options,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  className: string;
  teacherId: number | null;
  options: { value: number; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <select
          name="teacherId"
          defaultValue={teacherId ?? ""}
          key={teacherId ?? ""}
          aria-label={`Wali kelas ${className}`}
          className={`${selectClassName} w-auto min-w-56`}
        >
          <option value="">Belum ada wali kelas</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan"}
        </Button>
      </div>
      {state.message && (
        <p className={state.success ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">
          {state.message}
        </p>
      )}
    </form>
  );
}
