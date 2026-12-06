<script lang="ts">
  // Tombol untuk aksi satu klik (nonaktifkan akun, hapus jadwal) dengan konfirmasi sederhana.
  import type { SubmitFunction } from "$app/forms";
  import { enhance } from "$app/forms";
  import { Button } from "#lib/components/ui/button/index.js";
  import type { FormState } from "#lib/forms.js";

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
  let pending = $state(false);
  let confirming = $state(false);

  const submit: SubmitFunction = ({ cancel }) => {
    if (pending) return cancel();
    pending = true;
    return async ({ result, update }) => {
      if (result.type === "success" || result.type === "failure") outcome = (result.data ?? {}) as FormState;
      // `navigate: false`: tetap di alamat ini beserta query-nya, misalnya `?kelas=` (penjelasan di action-form.svelte).
      await update({ navigate: false });
      pending = false;
      confirming = false;
    };
  };
</script>

<form method="POST" {action} use:enhance={submit} class="flex flex-col gap-2">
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
  {#if outcome.message}
    <p class={outcome.success ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">
      {outcome.message}
    </p>
  {/if}
</form>
