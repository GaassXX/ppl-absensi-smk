"use client";

// Pilihan kelas untuk libur/kegiatan (I4-08): centang per tingkat dengan tombol cepat.
// Tidak mencentang kelas apa pun berarti berlaku untuk semua kelas.
import { useState } from "react";
import { FieldError } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { GRADES, gradeLabel } from "@/lib/academic";
import { cn } from "@/lib/utils";

export type PickerClass = { id: number; name: string; grade: number };

export function ClassPicker({ yearName, classes, defaultSelected }: { yearName: string | null; classes: PickerClass[]; defaultSelected: number[] }) {
  const [selected, setSelected] = useState(() => new Set(defaultSelected.filter((id) => classes.some((c) => c.id === id))));
  const grades = GRADES.filter((g) => classes.some((c) => c.grade === g));
  const chosen = classes.filter((c) => selected.has(c.id));

  const toggle = (ids: number[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  if (classes.length === 0) {
    return (
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Kelas yang terdampak</legend>
        <p className="text-sm text-muted-foreground">
          {yearName ? `Belum ada kelas di tahun ajaran ${yearName}.` : "Belum ada tahun ajaran untuk tanggal ini."} Entri ini berlaku untuk semua kelas.
        </p>
      </fieldset>
    );
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">Kelas yang terdampak{yearName && ` (tahun ajaran ${yearName})`}</legend>
      <p className="rounded-lg bg-muted p-3 text-base" aria-live="polite" data-testid="class-picker-summary">
        {chosen.length === 0 ? (
          <>
            Berlaku untuk <strong>semua kelas</strong>. Centang kelas tertentu jika hanya sebagian kelas yang terdampak.
          </>
        ) : (
          <>
            Berlaku untuk <strong>{chosen.length} kelas</strong>: {chosen.map((c) => c.name).join(", ")}.
          </>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => setSelected(new Set())} aria-pressed={chosen.length === 0}>
          Semua kelas
        </Button>
        {grades.map((g) => {
          const ids = classes.filter((c) => c.grade === g).map((c) => c.id);
          const all = ids.every((id) => selected.has(id));
          return (
            <Button key={g} type="button" variant="outline" onClick={() => toggle(ids, !all)} aria-pressed={all}>
              {all ? `Lepas kelas ${gradeLabel(g)}` : `Semua kelas ${gradeLabel(g)}`}
            </Button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3">
        {grades.map((g) => (
          <div key={g} className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-muted-foreground">Kelas {gradeLabel(g)}</p>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {classes
                .filter((c) => c.grade === g)
                .map((c) => (
                  <label
                    key={c.id}
                    className={cn("flex min-h-11 items-center gap-3 rounded-lg px-2 text-base hover:bg-muted md:min-h-9", selected.has(c.id) && "font-medium")}
                  >
                    <input
                      type="checkbox"
                      name="classIds"
                      value={c.id}
                      checked={selected.has(c.id)}
                      onChange={(e) => toggle([c.id], e.target.checked)}
                      className="size-5 shrink-0 accent-primary"
                    />
                    {c.name}
                  </label>
                ))}
            </div>
          </div>
        ))}
      </div>
      <FieldError name="classIds" />
    </fieldset>
  );
}
