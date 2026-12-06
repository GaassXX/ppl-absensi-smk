<script lang="ts">
  // Satu isian jam (jam dan menit) untuk form jadwal. Nilai "HH:MM" dikirim lewat isian tersembunyi.
  import { getFormContext } from "#lib/components/form/context.js";
  import { selectClassName } from "#lib/styles.js";

  const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));

  let {
    name,
    label,
    value,
    onChange,
    minutes,
  }: { name: string; label: string; value: string; onChange: (value: string) => void; minutes: string[] } = $props();

  const form = getFormContext();
  const error = $derived(form.state.fieldErrors?.[name]?.[0]);
  const hour = $derived(value.slice(0, 2));
  const minute = $derived(value.slice(3, 5));
  const errorId = $derived(`${name}-error`);
</script>

<fieldset class="flex min-w-0 flex-col gap-2">
  <legend class="mb-2 text-sm leading-none font-medium">{label}</legend>
  <div class="flex items-center gap-1.5">
    <!-- Memilih jam pertama kali langsung memakai menit 00. -->
    <select
      aria-label="{label}, jam"
      value={hour}
      onchange={(e) => onChange(e.currentTarget.value ? `${e.currentTarget.value}:${minute || "00"}` : "")}
      aria-invalid={!!error}
      aria-describedby={error ? errorId : undefined}
      class="{selectClassName} tabular-nums"
    >
      <option value="">--</option>
      {#each HOURS as h (h)}
        <option value={h}>{h}</option>
      {/each}
    </select>
    <span aria-hidden="true" class="font-medium text-muted-foreground">:</span>
    <select
      aria-label="{label}, menit"
      value={minute}
      disabled={!hour}
      onchange={(e) => onChange(`${hour}:${e.currentTarget.value}`)}
      aria-invalid={!!error}
      aria-describedby={error ? errorId : undefined}
      class="{selectClassName} tabular-nums"
    >
      {#if !hour}<option value="">--</option>{/if}
      {#each minutes as m (m)}
        <option value={m}>{m}</option>
      {/each}
    </select>
  </div>
  <input type="hidden" {name} {value} />
  {#if error}
    <p id={errorId} class="text-sm text-destructive">{error}</p>
  {/if}
</fieldset>
