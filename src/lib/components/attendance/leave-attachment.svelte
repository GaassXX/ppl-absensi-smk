<script lang="ts">
  // I4-16: lampiran surat izin di daftar pengajuan, halaman konfirmasi wali kelas, dan riwayat siswa.
  // Foto tampil sebagai gambar kecil yang bisa diperbesar di halaman ini (tanpa mengunduh). PDF dibuka di tab baru
  // dengan penampil PDF browser. File diambil dari /lampiran/[id], yang memeriksa hak akses.
  import FileText from "@lucide/svelte/icons/file-text";
  import { Button } from "#lib/components/ui/button/index.js";

  let {
    attachment,
  }: {
    attachment: { id: number; mimeType: string; deletedAt: Date | null } | null | undefined;
  } = $props();

  let dialog = $state<HTMLDialogElement>();
  /** Gambar besar baru dimuat saat dibuka, supaya file tidak diunduh dua kali. */
  let open = $state(false);
  const href = $derived(attachment ? `/lampiran/${attachment.id}` : "");
</script>

{#if attachment}
  {#if attachment.deletedAt}
    <p class="text-sm text-muted-foreground" data-testid="attachment-deleted">
      Lampiran sudah dihapus karena masa simpan berakhir.
    </p>
  {:else if attachment.mimeType === "application/pdf"}
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- alamat file, bukan halaman aplikasi -->
    <a
      {href}
      target="_blank"
      rel="noopener"
      class="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
      data-testid="attachment-link"
    >
      <FileText class="size-5" aria-hidden="true" />
      Buka surat (PDF)
    </a>
  {:else}
    <button
      type="button"
      onclick={() => {
        open = true;
        dialog?.showModal();
      }}
      class="flex w-fit items-center gap-3 rounded-lg p-1 text-left hover:bg-muted"
      data-testid="attachment-link"
    >
      <img src={href} alt="Lampiran surat" loading="lazy" class="size-16 rounded-md border object-cover" />
      <span class="text-sm font-medium text-primary">Lihat lampiran</span>
    </button>
    <dialog
      bind:this={dialog}
      aria-label="Lampiran surat"
      onclose={() => (open = false)}
      class="m-auto max-h-[95vh] max-w-[95vw] rounded-xl bg-card p-0 shadow-xl backdrop:bg-black/70"
    >
      <div class="flex items-center justify-between gap-2 border-b p-2">
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- alamat file, bukan halaman aplikasi -->
        <a {href} target="_blank" rel="noopener" class="px-2 text-sm font-medium text-primary hover:underline">
          Buka di tab baru
        </a>
        <Button type="button" onclick={() => dialog?.close()}>Tutup</Button>
      </div>
      {#if open}
        <img src={href} alt="Lampiran surat, ukuran besar" class="max-h-[85vh] w-auto object-contain" />
      {/if}
    </dialog>
  {/if}
{/if}
