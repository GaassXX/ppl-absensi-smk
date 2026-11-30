import { cancelDispensation, createDispensation } from "@/app/actions/dispensation";
import { ActionForm } from "@/components/form/action-form";
import { FieldError, TextAreaField, TextField } from "@/components/form/fields";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { EmptyRow } from "@/components/data-list";
import { formatLeaveRange } from "@/components/attendance/leave-badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { selectClassName } from "@/lib/styles";

type Dispensation = {
  id: number;
  dateFrom: Date;
  dateTo: Date;
  reason: string;
  reviewedBy: number | null;
  student: { name: string; nis: string; className: string };
  reviewer: { username: string } | null;
};

/**
 * MD-06: membuat dispensasi untuk beberapa siswa sekaligus dan melihat dispensasi yang sudah dibuat.
 * Dipakai guru (/guru/dispensasi) dan Admin TU (/admin/dispensasi).
 */
export function DispensationManager({
  basePath,
  classNames,
  className,
  students,
  today,
  dispensations,
  currentUserId,
  isAdmin,
}: {
  basePath: string;
  classNames: string[];
  className: string | undefined;
  students: { id: number; nis: string; name: string }[];
  today: string;
  dispensations: Dispensation[];
  currentUserId: number;
  isAdmin: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      <section className="surface flex flex-col gap-4 p-4">
        <h2 className="font-semibold">Buat dispensasi</h2>
        <form method="get" action={basePath} className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Kelas
            <select name="kelas" defaultValue={className ?? ""} className={`${selectClassName} min-w-40`}>
              <option value="">Pilih kelas</option>
              {classNames.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={buttonVariants({ variant: "outline" })}>
            Tampilkan siswa
          </button>
        </form>

        {className && (
          <ActionForm action={createDispensation} submitLabel="Simpan dispensasi" className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Siswa kelas {className}</legend>
              {students.length === 0 && <p className="text-sm text-muted-foreground">Tidak ada siswa aktif di kelas ini.</p>}
              <div className="grid gap-1 sm:grid-cols-2">
                {students.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                    <input type="checkbox" name="studentIds" value={s.id} className="size-4 accent-primary" />
                    <span>
                      {s.name} <span className="font-mono text-xs text-muted-foreground">{s.nis}</span>
                    </span>
                  </label>
                ))}
              </div>
              <FieldError name="studentIds" />
              <p className="text-xs text-muted-foreground">Siswa dari kelas lain bisa ditambahkan dengan menyimpan lagi setelah memilih kelasnya.</p>
            </fieldset>
            <div className="grid grid-cols-2 gap-3">
              <TextField name="dateFrom" label="Dari tanggal" type="date" defaultValue={today} required />
              <TextField name="dateTo" label="Sampai tanggal" type="date" defaultValue={today} required />
            </div>
            <TextAreaField
              name="reason"
              label="Kegiatan"
              maxLength={500}
              placeholder="Contoh: Lomba LKS tingkat kota, didampingi Bapak Budi."
              hint="Dispensasi langsung berlaku dan siswa tidak dihitung alpa pada tanggal tersebut."
            />
          </ActionForm>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">{isAdmin ? "Dispensasi terbaru" : "Dispensasi yang Anda buat"}</h2>
        <div className="surface overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Siswa</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Kegiatan</TableHead>
                {isAdmin && <TableHead>Dibuat oleh</TableHead>}
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dispensations.length === 0 && <EmptyRow colSpan={isAdmin ? 5 : 4}>Belum ada dispensasi.</EmptyRow>}
              {dispensations.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <span className="font-medium">{d.student.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {d.student.nis} · {d.student.className}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatLeaveRange(d.dateFrom, d.dateTo)}</TableCell>
                  <TableCell className="max-w-xs whitespace-normal">{d.reason}</TableCell>
                  {isAdmin && <TableCell className="text-muted-foreground">{d.reviewer?.username ?? "-"}</TableCell>}
                  <TableCell>
                    {(isAdmin || d.reviewedBy === currentUserId) && (
                      <ConfirmActionButton action={cancelDispensation.bind(null, d.id)} label="Batalkan" confirmLabel="Batalkan dispensasi ini?" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
