<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";
  import { Input } from "#lib/components/ui/input/index.js";
  import { fieldState, getFormContext } from "./context.js";
  import FieldShell from "./field-shell.svelte";
  import PasswordInput from "./password-input.svelte";

  let {
    name,
    label,
    hint,
    defaultValue,
    type,
    ...rest
  }: Omit<HTMLInputAttributes, "name" | "value" | "defaultValue" | "type" | "id" | "files"> & {
    name: string;
    label: string;
    hint?: string | Snippet;
    defaultValue?: string | number | null;
    type?: Exclude<HTMLInputTypeAttribute, "file">;
  } = $props();

  const form = getFormContext();
  const field = $derived(fieldState(form, name, defaultValue));
  const describedBy = $derived(field.error ? field.errorId : hint ? field.hintId : undefined);
</script>

<FieldShell id={field.id} {label} {hint} error={field.error}>
  {#if type === "password"}
    <!-- Isian password tidak pernah diisi ulang, dan punya tombol mata (PU-03). -->
    <PasswordInput id={field.id} {name} aria-invalid={!!field.error} aria-describedby={describedBy} {...rest} />
  {:else}
    <!-- `defaultValue` ikut diisi: setelah simpan berhasil, SvelteKit memanggil form.reset(), dan isian kembali ke
         defaultValue. Tanpa ini, isian yang dirender di browser menjadi kosong (pengganti `key` di versi React). -->
    <Input
      id={field.id}
      {name}
      {type}
      value={field.value}
      defaultValue={field.value}
      aria-invalid={!!field.error}
      aria-describedby={describedBy}
      {...rest}
    />
  {/if}
</FieldShell>
