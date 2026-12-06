<script lang="ts">
  import Download from "@lucide/svelte/icons/download";
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import ImportForm from "./import-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href="/admin/siswa" label="Data siswa" />
<PageHeader title="Impor Siswa dari CSV" description="Untuk mendaftarkan banyak siswa sekaligus, misalnya satu kelas." />

{#if data.defaultYear === null}
  <p class="surface p-5 text-base">
    Belum ada kelas di tahun ajaran berjalan.
    <a href="/admin/kelas" class="font-medium text-primary underline underline-offset-4">Tambahkan kelas</a>
    lebih dulu, lalu kembali ke sini.
  </p>
{:else}
  <div class="mb-6 flex max-w-xl flex-col gap-3 rounded-xl border border-dashed bg-muted/40 p-4 text-sm">
    <p class="text-base font-medium">Cara impor satu kelas</p>
    <ol class="list-inside list-decimal space-y-1 text-muted-foreground">
      <li>
        Unduh template, isi kolom <code>nis</code> dan <code>nama</code> (satu baris per siswa), lalu simpan sebagai CSV. Kolom
        <code>nisn</code>, <code>jk</code> (L/P), dan <code>angkatan</code> boleh dikosongkan.
      </li>
      <li>Pilih <strong>Kelas</strong> di bawah, pilih filenya, lalu periksa pratinjaunya.</li>
      <li>
        Klik <strong>Impor</strong>. Username dan <strong>password awal setiap siswa adalah NIS-nya</strong>. Siswa wajib
        mengganti password saat login pertama.
      </li>
    </ol>
    <!-- Link `download` tidak ditangani router SvelteKit, jadi file langsung diunduh. -->
    <div class="flex flex-wrap gap-2">
      <a href="/admin/siswa/impor/template" download class={legacyButtonVariants({ variant: "outline" })}>
        <Download aria-hidden="true" />
        Unduh template CSV
      </a>
      <a href="/admin/siswa/impor/template?kolom=kelas" download class={legacyButtonVariants({ variant: "ghost" })}>
        Template banyak kelas
      </a>
    </div>
    <pre class="overflow-x-auto rounded-lg bg-background p-3 font-mono text-sm">{`nis,nama,nisn,jk
2024101,Andi Saputra,0081234567,L
2024102,"Citra, Bunga",,P`}</pre>
    <p class="text-muted-foreground">
      Pemisah boleh koma atau titik koma. Dari Excel, simpan dengan "Save As" → CSV. Nama kelas di file boleh beda spasi atau
      huruf besar ("xi rpl1" dianggap XI RPL 1). Jika ada satu baris yang salah, seluruh impor dibatalkan dan daftar kesalahannya
      ditampilkan. Hubungkan orang tua lewat halaman siswa setelah impor.
    </p>
  </div>

  <ImportForm years={data.years} defaultYearId={data.defaultYear} defaultClassId={data.defaultClassId} />
{/if}
