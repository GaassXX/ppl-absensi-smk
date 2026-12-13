<script lang="ts">
  // Tombol untuk aksi satu klik (nonaktifkan akun, hapus jadwal) dengan konfirmasi sederhana.
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import { Button } from "#lib/components/ui/button/index.js";
  import type { FormState } from "#lib/forms.js";
  import { formSubmissions } from "./submissions.svelte.js";

  let {
    action,
    fields = {},
    label,
    confirmLabel,
    variant = "outline",
  }: {
    /** Alamat action, misalnya "?/setActive". */
    action: string;
    /** Isian tersembunyi yang ikut dikirim, misalnya `{ active: "false" }`. */
    fields?: Record<string, string>;
    label: string;
    /** Teks pertanyaan konfirmasi. Jika kosong, aksi langsung dijalankan. */
    confirmLabel?: string;
    variant?: "outline" | "destructive" | "default";
  } = $props();

  let outcome = $state<FormState>({});
  /** Nomor kiriman yang menghasilkan `outcome`. Pesannya disembunyikan jika form lain dikirim sesudahnya. */
  let outcomeFrom = $state(0);
  const shownOutcome = $derived(outcomeFrom === formSubmissions.latest ? outcome : {});
  let pending = $state(false);
  let confirming = $state(false);

  const submit: SubmitFunction = ({ cancel }) => {
    if (pending) return cancel();
    pending = true;
    const submission = formSubmissions.next();
    return async ({ result, update }) => {
      if (result.type === "success" || result.type === "failure") {
        outcome = (result.data ?? {}) as FormState;
        outcomeFrom = submission;
      }
      // `navigate: false`: tetap di alamat ini beserta query-nya, misalnya `?kelas=` (penjelasan di action-form.svelte).
      await update({ navigate: false });
      pending = false;
      confirming = false;
    };
  };
</script>

<!-- `whitespace-normal`: di sel tabel (yang tidak membungkus teks) pertanyaan konfirmasi tetap turun ke baris berikutnya,
     tidak memanjang keluar tabel. -->
<form method="POST" {action} use:enhance={submit} class="flex flex-col gap-2 whitespace-normal">
  {#each Object.entries(fields) as [name, value] (name)}
    <input type="hidden" {name} {value} />
  {/each}
  {#if confirming || !confirmLabel}
    <div class="flex flex-wrap items-center gap-2">
      {#if confirmLabel}<span class="text-sm">{confirmLabel}</span>{/if}
      <Button type="submit" {variant} disabled={pending}>
        {pending ? "Memproses..." : confirmLabel ? "Ya, lanjutkan" : label}
      </Button>
      {#if confirmLabel}
        <Button type="button" variant="ghost" onclick={() => (confirming = false)}>Batal</Button>
      {/if}
    </div>
  {:else}
    <div>
      <Button type="button" {variant} onclick={() => (confirming = true)}>{label}</Button>
    </div>
  {/if}
  {#if shownOutcome.message}
    <p class={shownOutcome.success ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">
      {shownOutcome.message}
    </p>
  {/if}
</form>
