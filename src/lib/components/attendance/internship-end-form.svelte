<script lang="ts">
  // D-27: mengubah tanggal selesai PKL satu siswa (ditarik lebih awal atau diperpanjang), dari daftar di /admin/pkl.
  // Dikirim ke action `end`. Formnya dibuka lewat tombol supaya baris tabel tetap ringkas.
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import { Button } from "#lib/components/ui/button/index.js";
  import type { FormState } from "#lib/forms.js";
  import { Input } from "#lib/components/ui/input/index.js";

  let { leaveId, studentName, dateTo }: { leaveId: number; studentName: string; dateTo: string } = $props();

  let open = $state(false);
  let outcome = $state<FormState>({});
  let pending = $state(false);

  const submit: SubmitFunction = ({ cancel }) => {
    if (pending) return cancel();
    pending = true;
    return async ({ result, update }) => {
      if (result.type === "success" || result.type === "failure") outcome = (result.data ?? {}) as FormState;
      await update({ reset: false, navigate: false });
      pending = false;
      if (result.type === "success") open = false;
    };
  };
</script>

{#if !open}
  <Button type="button" variant="outline" onclick={() => (open = true)} aria-label="Ubah tanggal selesai PKL {studentName}">
    Ubah tanggal selesai
  </Button>
  {#if outcome.success && outcome.message}
    <p class="text-sm whitespace-normal text-muted-foreground" aria-live="polite">{outcome.message}</p>
  {/if}
{:else}
  <form
    method="POST"
    action="?/end"
    use:enhance={submit}
    class="flex flex-col gap-2 whitespace-normal"
    aria-label="Tanggal selesai PKL {studentName}"
  >
    <input type="hidden" name="leaveId" value={leaveId} />
    <label for="pkl-end-{leaveId}" class="text-sm font-medium">Tanggal selesai baru</label>
    <Input id="pkl-end-{leaveId}" type="date" name="dateTo" value={dateTo} required class="w-44" />
    {#if outcome.message && !outcome.success}
      <p class="text-sm text-destructive" aria-live="polite">{outcome.message}</p>
    {/if}
    <div class="flex gap-2">
      <Button type="submit" disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
      <Button type="button" variant="ghost" onclick={() => (open = false)}>Batal</Button>
    </div>
  </form>
{/if}
