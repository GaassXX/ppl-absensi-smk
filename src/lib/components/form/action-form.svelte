<script lang="ts" module>
  /**
   * Apakah halaman yang sedang dibuka adalah hasil kiriman biasa (tanpa JavaScript) ke `action` ini.
   * SvelteKit menulis nama action di alamat, misalnya `?/create`; action default tidak punya nama.
   */
  function isOwnAction(url: { href: string; searchParams: Pick<URLSearchParams, "keys"> }, action: string | undefined) {
    const sent = [...url.searchParams.keys()].find((key) => key.startsWith("/"));
    return action ? new URL(action, url.href).searchParams.has(sent ?? "\0") : sent === undefined;
  }
</script>

<script lang="ts">
  // Form generik untuk form action SvelteKit, pengganti ActionForm (Server Action + useActionState).
  // Perilakunya dijaga sama:
  // - tombol menjadi "Menyimpan..." dan tidak bisa ditekan dua kali (daftar periksa 3.4 butir 11);
  // - saat gagal isian dipertahankan dan error muncul di dekat isiannya;
  // - saat berhasil tanpa pindah halaman, form dikosongkan agar pengguna tahu datanya sudah terkirim;
  // - aksi yang sulit dibatalkan bisa meminta konfirmasi dulu (prinsip UI/UX 7).
  import { tick, type Snippet } from "svelte";
  import type { SubmitFunction } from "$app/forms";
  import { afterNavigate } from "$app/navigation";
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
  import CircleCheck from "@lucide/svelte/icons/circle-check";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import { Alert, AlertDescription } from "#lib/components/ui/alert/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import type { FormState } from "#lib/forms.js";
  import { setFormContext } from "./context.js";

  let {
    action,
    submitLabel = "Simpan",
    pendingLabel = "Menyimpan...",
    confirm,
    idPrefix,
    enctype,
    submitClass,
    class: className,
    children,
  }: {
    /** Alamat action, misalnya "?/create". Kosong berarti action `default` di halaman ini. */
    action?: string;
    submitLabel?: string;
    pendingLabel?: string;
    /**
     * Untuk aksi yang sulit dibatalkan (prinsip UI/UX 7): kalimat akibat yang ditampilkan sebelum form
     * dikirim, dihitung dari isian. `null` berarti langsung dikirim.
     */
    confirm?: (formData: FormData) => string | null;
    /**
     * Awalan `id` isian, untuk form yang berbagi halaman dengan form lain yang nama isiannya sama
     * (misalnya dua isian `date`), agar setiap label tetap menunjuk ke isiannya sendiri.
     */
    idPrefix?: string;
    /** "multipart/form-data" untuk form yang berisi isian file. Tanpa ini, file tidak ikut terkirim. */
    enctype?: "multipart/form-data";
    /** Kelas tambahan tombol kirim, misalnya "w-full" agar selebar form di HP. */
    submitClass?: string;
    class?: string;
    children: Snippet;
  } = $props();

  const uid = $props.id();
  let formElement = $state<HTMLFormElement>();
  let continueButton = $state<HTMLButtonElement | null>(null);

  /** Hasil action terakhir dari form ini. Setiap form punya hasil sendiri, seperti useActionState. */
  let result = $state<FormState>();
  let pending = $state(false);
  /** Kalimat konfirmasi yang sedang ditampilkan. */
  let confirming = $state<string | null>(null);
  /** `true` setelah "Ya, lanjutkan", supaya kiriman berikutnya tidak ditanya lagi. */
  let confirmed = false;

  // Jika tombol ditekan sebelum JavaScript siap, form terkirim biasa dan halaman dirender ulang dengan
  // hasilnya di `page.form`. Hasil itu dipakai jika alamat halaman menunjuk ke action form ini.
  const nativeResult = $derived(page.form && isOwnAction(page.url, action) ? (page.form as FormState) : undefined);
  const formState = $derived(result ?? nativeResult ?? {});

  setFormContext({
    get state() {
      return formState;
    },
    get pending() {
      return pending;
    },
    get idPrefix() {
      return idPrefix;
    },
  });

  // Pindah halaman (termasuk ke data lain di halaman yang sama, misalnya siswa lain): hasil lama dibuang.
  afterNavigate(() => {
    result = undefined;
    confirming = null;
  });

  $effect(() => {
    if (confirming) continueButton?.focus();
  });

  const submit: SubmitFunction = ({ formData, cancel }) => {
    if (pending) return cancel();
    const message = confirmed ? null : (confirm?.(formData) ?? null);
    confirmed = false;
    if (message) {
      confirming = message;
      return cancel();
    }
    confirming = null;
    pending = true;
    return async ({ result: actionResult, update }) => {
      if (actionResult.type === "success" || actionResult.type === "failure") {
        result = (actionResult.data ?? {}) as FormState;
      }
      // Saat gagal isian tidak dikosongkan. Saat berhasil, data halaman dimuat ulang dulu, baru form dikosongkan
      // (kembali ke nilai awal yang baru). Bawaan SvelteKit membalik urutannya, sehingga form yang tetap tampil
      // setelah simpan (misalnya Pengaturan) sempat menampilkan nilai lama sekejap.
      // `navigate: false`: tetap di alamat ini, seperti Server Action. Bawaan SvelteKit 3.5 pindah ke alamat action
      // tanpa `?/nama`, padahal `?/nama` sudah menggantikan seluruh query halaman (misalnya `?dari=...&sampai=...`):
      // pilihan di alamat hilang, dan pesan hasilnya ikut terhapus oleh afterNavigate.
      await update({ reset: false, navigate: false });
      if (actionResult.type === "success" && formElement) {
        await tick();
        // Lewat prototipe, seperti SvelteKit, agar isian bernama "reset" tidak menutupi fungsinya.
        HTMLFormElement.prototype.reset.call(formElement);
      }
      pending = false;
    };
  };

  function continueSubmit() {
    confirmed = true;
    confirming = null;
    formElement?.requestSubmit();
  }
</script>

<form
  bind:this={formElement}
  method="POST"
  {action}
  {enctype}
  use:enhance={submit}
  oninput={() => (confirming = null)}
  novalidate
  class={className ?? "flex max-w-xl flex-col gap-5"}
>
  {#if formState.message}
    <Alert variant={formState.success ? "default" : "destructive"} aria-live="polite">
      {#if formState.success}<CircleCheck aria-hidden="true" />{/if}
      <AlertDescription class="whitespace-pre-line">{formState.message}</AlertDescription>
    </Alert>
  {/if}
  {@render children()}
  {#if confirming}
    <div
      role="alertdialog"
      aria-labelledby="{uid}-confirm"
      class="flex flex-col gap-3 rounded-xl border border-warning/50 bg-warning/10 p-4"
    >
      <p id="{uid}-confirm" class="flex gap-2 text-base">
        <TriangleAlert class="mt-1 size-5 shrink-0 text-[color-mix(in_oklch,var(--warning),black_25%)]" aria-hidden="true" />
        <span class="whitespace-pre-line">{confirming}</span>
      </p>
      <div class="flex flex-wrap gap-2">
        <Button type="button" bind:ref={continueButton} onclick={continueSubmit}>Ya, lanjutkan</Button>
        <Button type="button" variant="ghost" onclick={() => (confirming = null)}>Batal</Button>
      </div>
    </div>
  {:else}
    <div>
      <Button type="submit" class={submitClass} disabled={pending}>{pending ? pendingLabel : submitLabel}</Button>
    </div>
  {/if}
</form>
