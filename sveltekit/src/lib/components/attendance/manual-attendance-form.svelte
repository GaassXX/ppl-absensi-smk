<script lang="ts">
  // MD-01: form kecil per siswa di daftar hadir untuk absen manual oleh guru (dari manual-attendance-form.tsx).
  // Dikirim ke action `manual` di halaman sesi; id siswa ikut sebagai isian tersembunyi.
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import { Button } from "#lib/components/ui/button/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import type { FormState } from "#lib/forms.js";
  import { selectClassName } from "#lib/styles.js";

  let {
    studentId,
    studentName,
    defaultStatus,
  }: { studentId: number; studentName: string; defaultStatus: "HADIR" | "TERLAMBAT" } = $props();

  let open = $state(false);
  /**
   * Status awal diambil saat form dibuka, seperti `defaultValue` di React. Daftar hadir dimuat ulang setiap
   * 10 detik dan `defaultStatus` bisa berubah menjadi Terlambat; pilihan yang sedang diisi tidak ikut berubah.
   */
  let initialStatus = $state<"HADIR" | "TERLAMBAT">("HADIR");
  let outcome = $state<FormState>({});
  let pending = $state(false);
  const errors = $derived(outcome.fieldErrors ?? {});

  function show() {
    initialStatus = defaultStatus;
    open = true;
  }

  const submit: SubmitFunction = ({ cancel }) => {
    if (pending) return cancel();
    pending = true;
    return async ({ result, update }) => {
      if (result.type === "success" || result.type === "failure") outcome = (result.data ?? {}) as FormState;
      // Saat gagal, isian tetap seperti yang diketik. Saat berhasil, daftar hadir dimuat ulang dan form ini
      // diganti tombol "Batalkan manual". `navigate: false`: tetap di alamat ini (penjelasan di action-form.svelte).
      await update({ reset: false, navigate: false });
      pending = false;
    };
  };
</script>

{#if !open}
  <Button type="button" variant="outline" onclick={show} aria-label="Absen manual {studentName}">Absen manual</Button>
{:else}
  <form
    method="POST"
    action="?/manual"
    use:enhance={submit}
    class="flex min-w-56 flex-col gap-2"
    aria-label="Absen manual {studentName}"
  >
    <input type="hidden" name="studentId" value={studentId} />
    <select name="status" value={initialStatus} aria-label="Status {studentName}" class={selectClassName}>
      <option value="HADIR">Hadir</option>
      <option value="TERLAMBAT">Terlambat</option>
    </select>
    <Input
      name="reason"
      placeholder="Alasan, misalnya: HP mati"
      aria-label="Alasan absen manual {studentName}"
      aria-invalid={!!errors.reason}
      maxlength={200}
    />
    {#if errors.reason}
      <p class="text-sm text-destructive">{errors.reason[0]}</p>
    {:else if outcome.message}
      <p class={outcome.success ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">
        {outcome.message}
      </p>
    {/if}
    <div class="flex gap-2">
      <Button type="submit" disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
      <Button type="button" variant="ghost" onclick={() => (open = false)}>Batal</Button>
    </div>
  </form>
{/if}
