<script lang="ts">
  // I4-16: isian lampiran surat (foto atau PDF). Form-nya wajib `enctype="multipart/form-data"`.
  // - Foto dikecilkan di browser sebelum dikirim (sisi terpanjang 1600 piksel, JPG), supaya hemat kuota dan
  //   tidak melewati batas ukuran. Jika browser tidak bisa mengecilkannya, file asli yang dikirim.
  // - Ada pratinjau dan tombol Hapus pilihan sebelum dikirim.
  // - Tanpa atribut `capture`, HP menawarkan kamera, galeri, atau file sekaligus.
  import FileText from "@lucide/svelte/icons/file-text";
  import Upload from "@lucide/svelte/icons/upload";
  import type { Snippet } from "svelte";
  import { ATTACHMENT_ACCEPT, ATTACHMENT_MAX_BYTES, formatBytes } from "#lib/attendance/attachment-rules.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import { fieldState, getFormContext } from "./context.js";
  import FieldShell from "./field-shell.svelte";

  let { name = "attachment", label, hint }: { name?: string; label: string; hint?: string | Snippet } = $props();

  const MAX_SIDE = 1600;
  const MAX_MB = ATTACHMENT_MAX_BYTES / (1024 * 1024);

  const form = getFormContext();
  const field = $derived(fieldState(form, name));

  let input = $state<HTMLInputElement | null>(null);
  let preview = $state<{ url: string | null; name: string; size: number; shrunk: boolean } | null>(null);
  let processing = $state(false);
  let localError = $state<string | null>(null);

  /** Foto besar diubah menjadi JPG yang lebih kecil. Mengembalikan file asli jika tidak lebih kecil. */
  async function shrinkImage(file: File) {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // Latar putih, supaya PNG transparan (misalnya tangkapan layar) tidak menjadi hitam.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  }

  function setPreview(next: typeof preview) {
    if (preview?.url) URL.revokeObjectURL(preview.url);
    preview = next;
  }

  function clear() {
    if (input) input.value = "";
    setPreview(null);
    localError = null;
  }

  async function onchange() {
    localError = null;
    const original = input?.files?.[0];
    if (!input || !original) return setPreview(null);

    let file = original;
    if (original.type.startsWith("image/")) {
      processing = true;
      try {
        file = await shrinkImage(original);
      } catch {
        file = original; // misalnya format yang tidak bisa dibaca browser; server yang memeriksa
      } finally {
        processing = false;
      }
    }
    if (file.size > ATTACHMENT_MAX_BYTES) {
      clear();
      localError = `Ukuran file ${formatBytes(file.size)}, maksimal ${formatBytes(ATTACHMENT_MAX_BYTES)}. Untuk PDF, coba scan ulang dengan resolusi lebih rendah.`;
      return;
    }
    if (file !== original) {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
    }
    setPreview({
      url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      name: file.name,
      size: file.size,
      shrunk: file !== original,
    });
  }

  // Setelah form berhasil dikirim, ActionForm mengosongkan form; pratinjaunya ikut dihapus.
  $effect(() => {
    const owner = input?.form;
    if (!owner) return;
    const reset = () => setPreview(null);
    owner.addEventListener("reset", reset);
    return () => owner.removeEventListener("reset", reset);
  });

  $effect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
  });
</script>

<FieldShell id={field.id} {label} {hint} error={localError ?? field.error}>
  <!-- Bukan komponen Input: Input mengikat `value`, yang tidak boleh diisi program untuk isian file.
       Isian aslinya disembunyikan secara visual (tetap bisa difokus dan dibaca pembaca layar), dan <label> di bawahnya
       menjadi area pilih file, supaya tulisan bawaan browser ("Tidak ada file yang dipilih") tidak terpotong di HP. -->
  <input
    bind:this={input}
    id={field.id}
    {name}
    type="file"
    accept={ATTACHMENT_ACCEPT}
    aria-invalid={!!(localError ?? field.error)}
    aria-describedby={(localError ?? field.error) ? field.errorId : hint ? field.hintId : undefined}
    {onchange}
    class="peer sr-only"
  />
  <label
    for={field.id}
    class="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-input bg-card px-3 py-3 text-sm font-medium shadow-xs transition-colors hover:bg-muted peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-aria-invalid:border-destructive dark:bg-input/30"
  >
    <span class="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" aria-hidden="true">
      <Upload class="size-4" />
    </span>
    <span class="min-w-0 flex-1">{preview ? "Ganti file" : `Pilih foto atau PDF (maks. ${MAX_MB} MB)`}</span>
  </label>
  {#if processing}
    <p class="text-sm text-muted-foreground" aria-live="polite">Mengecilkan foto...</p>
  {:else if preview}
    <div class="flex items-center gap-3 rounded-lg border bg-muted/40 p-2" data-testid="attachment-preview">
      {#if preview.url}
        <img src={preview.url} alt="Pratinjau lampiran" class="size-20 shrink-0 rounded-md border object-cover" />
      {:else}
        <FileText class="size-10 shrink-0 text-muted-foreground" aria-hidden="true" />
      {/if}
      <div class="min-w-0 flex-1 text-sm">
        <p class="line-clamp-2 font-medium break-all">{preview.name}</p>
        <p class="text-muted-foreground">{formatBytes(preview.size)}{preview.shrunk ? " · sudah dikecilkan" : ""}</p>
      </div>
      <Button type="button" variant="ghost" size="sm" class="shrink-0" aria-label="Hapus pilihan" onclick={clear}>Hapus</Button>
    </div>
  {/if}
</FieldShell>
