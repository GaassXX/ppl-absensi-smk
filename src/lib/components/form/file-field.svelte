<script lang="ts">
  // Isian file, misalnya file CSV impor siswa. Form-nya wajib memakai `enctype="multipart/form-data"`.
  // Seperti password, isian file tidak bisa diisi ulang dari server setelah gagal (browser melarangnya).
  // Saat form dikirim lewat JavaScript, file yang dipilih tetap ada karena form tidak dikosongkan.
  import type { Snippet } from "svelte";
  import { Input } from "#lib/components/ui/input/index.js";
  import { fieldState, getFormContext } from "./context.js";
  import FieldShell from "./field-shell.svelte";

  let {
    name,
    label,
    hint,
    accept,
    required,
    onFileChange,
  }: {
    name: string;
    label: string;
    hint?: string | Snippet;
    accept?: string;
    required?: boolean;
    /** Dipanggil setiap pilihan file berubah, misalnya untuk pratinjau isi file. */
    onFileChange?: (file: File | undefined) => void;
  } = $props();

  const form = getFormContext();
  const field = $derived(fieldState(form, name));
</script>

<FieldShell id={field.id} {label} {hint} error={field.error}>
  <Input
    id={field.id}
    {name}
    type="file"
    {accept}
    {required}
    aria-invalid={!!field.error}
    aria-describedby={field.error ? field.errorId : hint ? field.hintId : undefined}
    onchange={(event) => onFileChange?.(event.currentTarget.files?.[0])}
  />
</FieldShell>
