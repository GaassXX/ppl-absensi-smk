<script lang="ts">
  // Textarea alasan yang ikut membaca error dan nilai sebelumnya dari ActionForm (reason-field.tsx).
  // Bentuknya sedikit berbeda dari TextAreaField (huruf lebih kecil di layar lebar); disalin apa adanya.
  import { fieldState, getFormContext } from "#lib/components/form/context.js";
  import { Label } from "#lib/components/ui/label/index.js";

  const form = getFormContext();
  const field = $derived(fieldState(form, "reason"));
</script>

<div class="flex flex-col gap-2">
  <Label for="reason">Alasan</Label>
  <textarea
    id="reason"
    name="reason"
    value={field.value}
    defaultValue={field.value}
    rows={3}
    maxlength={500}
    placeholder="Contoh: Demam sejak semalam, surat dokter menyusul."
    aria-invalid={!!field.error}
    aria-describedby={field.error ? "reason-error" : undefined}
    class="w-full rounded-lg border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
  ></textarea>
  {#if field.error}
    <p id="reason-error" class="text-sm text-destructive">{field.error}</p>
  {/if}
</div>
