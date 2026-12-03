"use client";

import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { selectClassName } from "@/lib/styles";
import { useFormContext } from "./action-form";
import { PasswordInput } from "./password-input";

type BaseProps = {
  name: string;
  label: string;
  hint?: ReactNode;
};

/** `id` elemen isian: nama isian, ditambah awalan jika form memakai `idPrefix`. */
export function useFieldId(name: string) {
  const { idPrefix } = useFormContext();
  return idPrefix ? `${idPrefix}-${name}` : name;
}

function useField(name: string, defaultValue?: string | number | null) {
  const { state } = useFormContext();
  const id = useFieldId(name);
  const error = state.fieldErrors?.[name]?.[0];
  // Setelah gagal, tampilkan nilai yang terakhir dikirim; selain itu nilai awal dari database.
  const value = state.values?.[name] ?? (defaultValue == null ? "" : String(defaultValue));
  return { id, error, value, errorId: `${id}-error`, hintId: `${id}-hint` };
}

function FieldShell({
  id,
  label,
  hint,
  error,
  children,
}: Omit<BaseProps, "name"> & { id: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  name,
  label,
  hint,
  defaultValue,
  type,
  ...props
}: BaseProps & Omit<ComponentProps<"input">, "name" | "defaultValue"> & { defaultValue?: string | number | null }) {
  const { id, error, value, errorId, hintId } = useField(name, defaultValue);
  const describedBy = error ? errorId : hint ? hintId : undefined;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      {type === "password" ? (
        // Field password tidak pernah diisi ulang, dan punya tombol mata (PU-03).
        <PasswordInput id={id} name={name} aria-invalid={!!error} aria-describedby={describedBy} {...props} />
      ) : (
        <Input
          id={id}
          name={name}
          type={type}
          defaultValue={value}
          // `key` memaksa input membaca ulang defaultValue setelah server mengembalikan nilai.
          key={value}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...props}
        />
      )}
    </FieldShell>
  );
}

export type SelectOption = { value: string | number; label: string; disabled?: boolean };

export function SelectField({
  name,
  label,
  hint,
  options,
  groups,
  placeholder,
  defaultValue,
  disabled,
  onChange,
}: BaseProps & {
  options?: SelectOption[];
  /** Pilihan yang dikelompokkan, misalnya kelas per tingkat. */
  groups?: { label: string; options: SelectOption[] }[];
  placeholder?: string;
  defaultValue?: string | number | null;
  disabled?: boolean;
  /** Untuk isian lain yang terisi otomatis dari pilihan ini. */
  onChange?: (value: string) => void;
}) {
  const { id, error, value, errorId, hintId } = useField(name, defaultValue);
  const renderOption = (o: SelectOption) => (
    <option key={o.value} value={o.value} disabled={o.disabled}>
      {o.label}
    </option>
  );
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        name={name}
        key={value}
        defaultValue={value}
        disabled={disabled}
        onChange={onChange && ((e) => onChange(e.target.value))}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={selectClassName}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options?.map(renderOption)}
        {groups?.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.options.map(renderOption)}
          </optgroup>
        ))}
      </select>
    </FieldShell>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  defaultChecked,
}: BaseProps & { defaultChecked?: boolean }) {
  const { state } = useFormContext();
  const checked = state.values ? state.values[name] === "on" : !!defaultChecked;
  return (
    <div className="flex flex-col gap-1">
      <label className="flex min-h-11 items-center gap-3 text-base font-medium md:min-h-0">
        <input
          type="checkbox"
          name={name}
          key={String(checked)}
          defaultChecked={checked}
          className="size-5 shrink-0 accent-primary"
        />
        {label}
      </label>
      {hint && <p className="pl-8 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="surface flex flex-col gap-5 p-5 pt-4">
      <legend className="sr-only">{title}</legend>
      <p className="-mx-5 border-b px-5 pb-3 text-sm font-semibold" aria-hidden>
        {title}
      </p>
      {children}
    </fieldset>
  );
}

/** Pesan error untuk field yang tidak memakai komponen di atas (misalnya daftar checkbox). */
export function FieldError({ name }: { name: string }) {
  const { state } = useFormContext();
  const id = useFieldId(name);
  const error = state.fieldErrors?.[name]?.[0];
  return error ? (
    <p id={`${id}-error`} className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}

export function TextAreaField({
  name,
  label,
  hint,
  defaultValue,
  rows = 3,
  maxLength,
  placeholder,
}: BaseProps & { defaultValue?: string | null; rows?: number; maxLength?: number; placeholder?: string }) {
  const { id, error, value, errorId, hintId } = useField(name, defaultValue);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <textarea
        id={id}
        name={name}
        key={value}
        defaultValue={value}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30"
      />
    </FieldShell>
  );
}
