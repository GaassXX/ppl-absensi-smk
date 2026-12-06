<script lang="ts">
  import type { Snippet } from "svelte";
  import { fieldState, getFormContext } from "./context.js";
  import FieldShell from "./field-shell.svelte";

  let {
    name,
    label,
    hint,
    defaultValue,
    rows = 3,
    maxlength,
    placeholder,
  }: {
    name: string;
    label: string;
    hint?: string | Snippet;
    defaultValue?: string | null;
    rows?: number;
    maxlength?: number;
    placeholder?: string;
  } = $props();

  const form = getFormContext();
  const field = $derived(fieldState(form, name, defaultValue));
</script>

<FieldShell id={field.id} {label} {hint} error={field.error}>
  <textarea
    id={field.id}
    {name}
    value={field.value}
    defaultValue={field.value}
    {rows}
    {maxlength}
    {placeholder}
    aria-invalid={!!field.error}
    aria-describedby={field.error ? field.errorId : hint ? field.hintId : undefined}
    class="w-full rounded-lg border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30"
  ></textarea>
</FieldShell>
