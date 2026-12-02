import { Download } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { buttonVariants } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { getClassNames } from "@/lib/queries/master-data";
import { ImportStudentsForm } from "./import-form";

export default async function ImportStudentsPage({ searchParams }: PageProps<"/admin/siswa/impor">) {
  await requireRole("ADMIN");
  const [{ kelas }, classNames] = await Promise.all([searchParams, getClassNames()]);
  const defaultClass = typeof kelas === "string" && classNames.includes(kelas) ? kelas : undefined;

  return (
    <>
      <BackLink href="/admin/siswa" label="Data siswa" />
      <PageHeader title="Impor Siswa dari CSV" description="Untuk mendaftarkan banyak siswa sekaligus, misalnya satu kelas." />

      <div className="mb-6 flex max-w-xl flex-col gap-3 rounded-xl border border-dashed bg-muted/40 p-4 text-sm">
        <p className="font-medium">Cara impor satu kelas</p>
        <ol className="list-inside list-decimal space-y-1 text-muted-foreground">
          <li>Unduh template, isi kolom <code>nis</code> dan <code>nama</code> (satu baris per siswa), lalu simpan sebagai CSV.</li>
          <li>Isi <strong>Kelas</strong> di bawah, pilih filenya, lalu periksa pratinjaunya.</li>
          <li>
            Klik <strong>Impor</strong>. Username dan <strong>password awal setiap siswa adalah NIS-nya</strong>. Siswa wajib
            mengganti password saat login pertama.
          </li>
        </ol>
        <div className="flex flex-wrap gap-2">
          <a href="/admin/siswa/impor/template" download className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Download aria-hidden />
            Unduh template CSV
          </a>
          <a href="/admin/siswa/impor/template?kolom=kelas" download className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Template banyak kelas (nis, nama, kelas)
          </a>
        </div>
        <pre className="overflow-x-auto rounded-lg bg-background p-3 font-mono text-xs">
{`nis,nama
2024101,Andi Saputra
2024102,"Citra, Bunga"`}
        </pre>
        <p className="text-muted-foreground">
          Pemisah boleh koma atau titik koma. Dari Excel, simpan dengan &quot;Save As&quot; → CSV. Jika ada satu baris yang salah,
          seluruh impor dibatalkan dan daftar kesalahannya ditampilkan. Hubungkan orang tua lewat halaman ubah siswa setelah impor.
        </p>
      </div>

      <ImportStudentsForm classNames={classNames} defaultClass={defaultClass} />
    </>
  );
}
