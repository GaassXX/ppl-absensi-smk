<script lang="ts" module>
  export type SelectOption = { value: string | number; label: string; disabled?: boolean };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { selectClassName } from "#lib/styles.js";
  import { fieldState, getFormContext } from "./context.js";
  import FieldShell from "./field-shell.svelte";

  let {
    name,
    label,
    hint,
    options,
    groups,
    placeholder,
    defaultValue,
    disabled,
    onChange,
  }: {
    name: string;
    label: string;
    hint?: string | Snippet;
    options?: SelectOption[];
    /** Pilihan yang dikelompokkan, misalnya kelas per tingkat. */
    groups?: { label: string; options: SelectOption[] }[];
    placeholder?: string;
    defaultValue?: string | number | null;
    disabled?: boolean;
    /** Untuk isian lain yang terisi otomatis dari pilihan ini. */
    onChange?: (value: string) => void;
  } = $props();

  const form = getFormContext();
  const field = $derived(fieldState(form, name, defaultValue));
</script>

{#snippet option(o: SelectOption)}
  <!-- Nilai pilihan selalu teks, supaya cocok dengan nilai isian (Svelte membandingkan dengan ===). -->
  <option value={String(o.value)} disabled={o.disabled}>{o.label}</option>
{/snippet}

<FieldShell id={field.id} {label} {hint} error={field.error}>
  <select
    id={field.id}
    {name}
    value={field.value}
    defaultValue={field.value}
    {disabled}
    onchange={onChange && ((event) => onChange(event.currentTarget.value))}
    aria-invalid={!!field.error}
    aria-describedby={field.error ? field.errorId : hint ? field.hintId : undefined}
    class={selectClassName}
  >
    {#if placeholder !== undefined}
      <option value="">{placeholder}</option>
    {/if}
    {#each options ?? [] as o (o.value)}
      {@render option(o)}
    {/each}
    {#each groups ?? [] as group (group.label)}
      <optgroup label={group.label}>
        {#each group.options as o (o.value)}
          {@render option(o)}
        {/each}
      </optgroup>
    {/each}
  </select>
</FieldShell>
