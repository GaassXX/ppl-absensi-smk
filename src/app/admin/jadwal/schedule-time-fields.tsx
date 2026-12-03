"use client";

// Input jam jadwal (PU-13): jam dan menit dipilih dari dropdown (menit per 5), lalu tombol
// 1 JP, 2 JP, ... mengisi jam selesai otomatis. Nilai dikirim sebagai startTime/endTime "HH:MM",
// jadi validasi dan pengecekan bentrok di Server Action tidak berubah.
import { useId, useState } from "react";
import { useFormContext } from "@/components/form/action-form";
import { buttonVariants } from "@/components/ui/button";
import { LESSON_COUNTS, addMinutes, lessonCount, minuteOptions, parseHhmm } from "@/lib/schedule-time";
import { selectClassName } from "@/lib/styles";

const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));

export function ScheduleTimeFields({
  defaultStart,
  defaultEnd,
  lessonMinutes,
}: {
  defaultStart?: string;
  defaultEnd?: string;
  lessonMinutes: number;
}) {
  const { state } = useFormContext();
  // Setelah gagal, pakai nilai yang terakhir dikirim; selain itu nilai dari database.
  const [start, setStart] = useState(state.values?.startTime ?? defaultStart ?? "");
  const [end, setEnd] = useState(state.values?.endTime ?? defaultEnd ?? "");
  const minutes = minuteOptions(start, end);
  const selected = lessonCount(start, end, lessonMinutes);
  const groupId = useId();

  // Mengubah jam mulai ikut menggeser jam selesai, sehingga lama pelajaran tetap.
  function changeStart(next: string) {
    const oldStart = parseHhmm(start);
    const oldEnd = parseHhmm(end);
    setStart(next);
    if (next && oldStart !== null && oldEnd !== null && oldEnd > oldStart) {
      const shifted = addMinutes(next, oldEnd - oldStart);
      if (shifted) setEnd(shifted);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <TimeSelect name="startTime" label="Jam mulai" value={start} onChange={changeStart} minutes={minutes} />
        <TimeSelect name="endTime" label="Jam selesai" value={end} onChange={setEnd} minutes={minutes} />
      </div>

      <div className="flex flex-col gap-2">
        <p id={`${groupId}-label`} className="text-sm font-medium">
          Lama pelajaran
        </p>
        <div role="group" aria-labelledby={`${groupId}-label`} aria-describedby={`${groupId}-hint`} className="flex flex-wrap gap-2">
          {LESSON_COUNTS.map((n) => {
            const target = start ? addMinutes(start, n * lessonMinutes) : null;
            return (
              <button
                key={n}
                type="button"
                aria-pressed={selected === n}
                disabled={!target}
                title={target ? `${n * lessonMinutes} menit, selesai ${target}` : "Pilih jam mulai dulu"}
                onClick={() => target && setEnd(target)}
                className={buttonVariants({ variant: selected === n ? "default" : "outline", size: "sm" })}
              >
                {n} JP
              </button>
            );
          })}
        </div>
        <p id={`${groupId}-hint`} className="text-sm text-muted-foreground">
          1 JP = {lessonMinutes} menit (diatur di menu Pengaturan). Tombol JP mengisi jam selesai, dan jam selesai tetap bisa diubah.
          Mengubah jam mulai ikut menggeser jam selesai.
        </p>
      </div>
    </div>
  );
}

function TimeSelect({
  name,
  label,
  value,
  onChange,
  minutes,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  minutes: string[];
}) {
  const { state } = useFormContext();
  const error = state.fieldErrors?.[name]?.[0];
  const hour = value.slice(0, 2);
  const minute = value.slice(3, 5);
  const errorId = `${name}-error`;

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm leading-none font-medium">{label}</legend>
      <div className="flex items-center gap-1.5">
        <select
          aria-label={`${label}, jam`}
          value={hour}
          // Memilih jam pertama kali langsung memakai menit 00.
          onChange={(e) => onChange(e.target.value ? `${e.target.value}:${minute || "00"}` : "")}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={`${selectClassName} tabular-nums`}
        >
          <option value="">--</option>
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span aria-hidden className="font-medium text-muted-foreground">
          :
        </span>
        <select
          aria-label={`${label}, menit`}
          value={minute}
          disabled={!hour}
          onChange={(e) => onChange(`${hour}:${e.target.value}`)}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={`${selectClassName} tabular-nums`}
        >
          {!hour && <option value="">--</option>}
          {minutes.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>
      <input type="hidden" name={name} value={value} />
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
