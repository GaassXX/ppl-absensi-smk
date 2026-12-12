<script lang="ts">
  // D-25: guru mapel menandai izin/sakit yang masih menunggu sebagai "tidak jelas", dari baris daftar hadir.
  // Dikirim ke action `concern` di halaman sesi guru. Keputusan tetap di wali kelas.
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import type { FormState } from "#lib/forms.js";

  let { leaveId, studentName, myNote }: { leaveId: number; studentName: string; myNote: string | null } = $props();

  let open = $state(false);
  let outcome = $state<FormState>({});
  let pending = $state(false);
  const errors = $derived(outcome.fieldErrors ?? {});

  const submit: SubmitFunction = ({ cancel }) => {
    if (pending) return cancel();
    pending = true;
    return async ({ result, update }) => {
      if (result.type === "success" || result.type === "failure") outcome = (result.data ?? {}) as FormState;
      // `navigate: false`: tetap di alamat ini (penjelasan di action-form.svelte).
      await update({ reset: false, navigate: false });
      pending = false;
      if (result.type === "success") open = false;
    };
  };
</script>

{#if myNote && !open}
  <div class="mt-2 flex flex-wrap items-center gap-2 max-md:justify-end">
    <Button type="button" variant="outline" onclick={() => (open = true)} aria-label="Ubah catatan izin {studentName}">
      Ubah catatan
    </Button>
    <ConfirmActionButton
      action="?/cancelConcern"
      fields={{ leaveId: String(leaveId) }}
      label="Batalkan catatan"
      confirmLabel="Batalkan catatan untuk wali kelas?"
      variant="outline"
    />
  </div>
{:else if !open}
  <div class="mt-2">
    <Button type="button" variant="outline" onclick={() => (open = true)} aria-label="Izin tidak jelas? {studentName}">
      Izin tidak jelas?
    </Button>
    {#if outcome.success && outcome.message}
      <p class="mt-1 text-sm text-muted-foreground" aria-live="polite">{outcome.message}</p>
    {/if}
  </div>
{:else}
  <form
    method="POST"
    action="?/concern"
    use:enhance={submit}
    class="mt-2 flex max-w-72 flex-col gap-2 whitespace-normal"
    aria-label="Catatan izin {studentName}"
  >
    <input type="hidden" name="leaveId" value={leaveId} />
    <label for="concern-{leaveId}" class="text-sm font-medium">Apa yang tidak jelas?</label>
    <textarea
      id="concern-{leaveId}"
      name="note"
      rows="3"
      maxlength={300}
      placeholder="Contoh: alasan tidak jelas, tadi pagi siswa terlihat di kantin"
      defaultValue={myNote ?? ""}
      aria-invalid={!!errors.note}
      class="w-full rounded-lg border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30"
    ></textarea>
    <p class="text-sm text-muted-foreground">Catatan dikirim ke wali kelas. Wali kelas yang memutuskan izin ini.</p>
    {#if errors.note}
      <p class="text-sm text-destructive">{errors.note[0]}</p>
    {:else if outcome.message && !outcome.success}
      <p class="text-sm text-destructive" aria-live="polite">{outcome.message}</p>
    {/if}
    <div class="flex gap-2">
      <Button type="submit" disabled={pending}>{pending ? "Mengirim..." : "Kirim ke wali kelas"}</Button>
      <Button type="button" variant="ghost" onclick={() => (open = false)}>Batal</Button>
    </div>
  </form>
{/if}
