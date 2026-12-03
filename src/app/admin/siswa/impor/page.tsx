import Link from "next/link";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { buttonVariants } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { getImportYears } from "./data";
import { ImportStudentsForm } from "./import-form";

export default async function ImportStudentsPage({ searchParams }: PageProps<"/admin/siswa/impor">) {
  await requireRole("ADMIN");
  const [{ kelas }, years] = await Promise.all([searchParams, getImportYears()]);
  // Kelas awal dari daftar siswa yang sedang difilter (`?kelas=<id kelas>`).
  const defaultYear = years.find((y) => y.classes.some((c) => String(c.id) === kelas)) ?? years[0];
  const defaultClassId = defaultYear?.classes.find((c) => String(c.id) === kelas)?.id;

  return (
    <>
      <BackLink href="/admin/siswa" label="Data siswa" />
      <PageHeader title="Impor Siswa dari CSV" description="Untuk mendaftarkan banyak siswa sekaligus, misalnya satu kelas." />

      {!defaultYear || defaultYear.classes.length === 0 ? (
        <p className="surface p-5 text-base">
          Belum ada kelas di tahun ajaran berjalan.{" "}
          <Link href="/admin/kelas" className="font-medium text-primary underline underline-offset-4">
            Tambahkan kelas
          </Link>{" "}
          lebih dulu, lalu kembali ke sini.
        </p>
      ) : (
        <>
          <div className="mb-6 flex max-w-xl flex-col gap-3 rounded-xl border border-dashed bg-muted/40 p-4 text-sm">
            <p className="text-base font-medium">Cara impor satu kelas</p>
            <ol className="list-inside list-decimal space-y-1 text-muted-foreground">
              <li>
                Unduh template, isi kolom <code>nis</code> dan <code>nama</code> (satu baris per siswa), lalu simpan sebagai CSV. Kolom <code>nisn</code>
                , <code>jk</code> (L/P), dan <code>angkatan</code> boleh dikosongkan.
              </li>
              <li>
                Pilih <strong>Kelas</strong> di bawah, pilih filenya, lalu periksa pratinjaunya.
              </li>
              <li>
                Klik <strong>Impor</strong>. Username dan <strong>password awal setiap siswa adalah NIS-nya</strong>. Siswa wajib mengganti password saat
                login pertama.
              </li>
            </ol>
            <div className="flex flex-wrap gap-2">
              <a href="/admin/siswa/impor/template" download className={buttonVariants({ variant: "outline" })}>
                <Download aria-hidden />
                Unduh template CSV
              </a>
              <a href="/admin/siswa/impor/template?kolom=kelas" download className={buttonVariants({ variant: "ghost" })}>
                Template banyak kelas
              </a>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-background p-3 font-mono text-sm">
              {`nis,nama,nisn,jk
2024101,Andi Saputra,0081234567,L
2024102,"Citra, Bunga",,P`}
            </pre>
            <p className="text-muted-foreground">
              Pemisah boleh koma atau titik koma. Dari Excel, simpan dengan &quot;Save As&quot; → CSV. Nama kelas di file boleh beda spasi atau huruf
              besar (&quot;xi rpl1&quot; dianggap XI RPL 1). Jika ada satu baris yang salah, seluruh impor dibatalkan dan daftar kesalahannya
              ditampilkan. Hubungkan orang tua lewat halaman siswa setelah impor.
            </p>
          </div>

          <ImportStudentsForm years={years} defaultYearId={defaultYear.id} defaultClassId={defaultClassId} />
        </>
      )}
    </>
  );
}
