// Penghubung ActionForm dengan isian di dalamnya (TextField, SelectField, ...). Isian membaca pesan error
// dan nilai sebelumnya dari sini, jadi halaman cukup menyusun isiannya saja.
import { createContext } from "svelte";
import type { FormState } from "#lib/forms.js";

export type FormContext = {
  /** Hasil action terakhir: pesan, error per isian, dan nilai yang dikirim. */
  readonly state: FormState;
  readonly pending: boolean;
  readonly idPrefix?: string;
};

const [getContext, setContext, hasContext] = createContext<FormContext>();

const EMPTY: FormContext = { state: {}, pending: false };

export const setFormContext = setContext;

/** Context form terdekat. Di luar ActionForm, isian tetap bisa dipakai tanpa error dan nilai sebelumnya. */
export function getFormContext(): FormContext {
  return hasContext() ? getContext() : EMPTY;
}

/** `id` elemen isian: nama isian, ditambah awalan jika form memakai `idPrefix`. */
export function fieldId(form: FormContext, name: string) {
  return form.idPrefix ? `${form.idPrefix}-${name}` : name;
}

/** Keadaan satu isian. Setelah gagal, nilai yang terakhir dikirim; selain itu nilai awal dari database. */
export function fieldState(form: FormContext, name: string, defaultValue?: string | number | null) {
  const id = fieldId(form, name);
  const error = form.state.fieldErrors?.[name]?.[0];
  const value = form.state.values?.[name] ?? (defaultValue == null ? "" : String(defaultValue));
  return { id, error, value, errorId: `${id}-error`, hintId: `${id}-hint` };
}
