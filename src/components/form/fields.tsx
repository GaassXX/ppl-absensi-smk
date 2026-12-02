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

function useField(name: string, defaultValue?: string | number | null) {
  const { state } = useFormContext();
  const error = state.fieldErrors?.[name]?.[0];
  // Setelah gagal, tampilkan nilai yang terakhir dikirim; selain itu nilai awal dari database.
  const value = state.values?.[name] ?? (defaultValue == null ? "" : String(defaultValue));
  return { error, value, errorId: `${name}-error`, hintId: `${name}-hint` };
}

function FieldShell({
  name,
  label,
  hint,
  error,
  children,
}: BaseProps & { error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && !error && (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="text-sm text-destructive">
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
  const { error, value, errorId, hintId } = useField(name, defaultValue);
  const describedBy = error ? errorId : hint ? hintId : undefined;
  return (
    <FieldShell name={name} label={label} hint={hint} error={error}>
      {type === "password" ? (
        // Field password tidak pernah diisi ulang, dan punya tombol mata (PU-03).
        <PasswordInput id={name} name={name} aria-invalid={!!error} aria-describedby={describedBy} {...props} />
      ) : (
        <Input
          id={name}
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

export function SelectField({
  name,
  label,
  hint,
  options,
  placeholder,
  defaultValue,
}: BaseProps & {
  options: { value: string | number; label: string }[];
  placeholder?: string;
  defaultValue?: string | number | null;
}) {
  const { error, value, errorId, hintId } = useField(name, defaultValue);
  return (
    <FieldShell name={name} label={label} hint={hint} error={error}>
      <select
        id={name}
        name={name}
        key={value}
        defaultValue={value}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={selectClassName}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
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
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          name={name}
          key={String(checked)}
          defaultChecked={checked}
          className="size-4 accent-primary"
        />
        {label}
      </label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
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
  const error = state.fieldErrors?.[name]?.[0];
  return error ? (
    <p id={`${name}-error`} className="text-sm text-destructive">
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
  const { error, value, errorId, hintId } = useField(name, defaultValue);
  return (
    <FieldShell name={name} label={label} hint={hint} error={error}>
      <textarea
        id={name}
        name={name}
        key={value}
        defaultValue={value}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"
      />
    </FieldShell>
  );
}
