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
  /** Pembuat dispensasi (DB-14). */
  createdBy: number;
  student: { name: string; nis: string; className: string };
  /** Nama guru/Admin TU pembuat dispensasi. */
  createdByName: string | null;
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
  classDispensations,
  homeroomLabel,
  currentUserId,
  isAdmin,
}: {
  basePath: string;
  classNames: string[];
  className: string | undefined;
  students: { id: number; nis: string; name: string }[];
  today: string;
  dispensations: Dispensation[];
  /** Untuk wali kelas: semua dispensasi siswa kelasnya, dari guru mana pun (PU-15). */
  classDispensations?: Dispensation[] | null;
  /** Nama kelas wali, misalnya "XI RPL 1". */
  homeroomLabel?: string;
  currentUserId: number;
  isAdmin: boolean;
}) {
  // Pembuat atau Admin TU yang bisa membatalkan (aturan di cancelDispensation).
  const canCancel = (d: Dispensation) => isAdmin || d.createdBy === currentUserId;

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
                      {s.name} <span className="font-mono text-sm text-muted-foreground">{s.nis}</span>
                    </span>
                  </label>
                ))}
              </div>
              <FieldError name="studentIds" />
              <p className="text-sm text-muted-foreground">Siswa dari kelas lain bisa ditambahkan dengan menyimpan lagi setelah memilih kelasnya.</p>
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

      {classDispensations && (
        <section className="flex flex-col gap-2" aria-labelledby="class-dispensations" data-testid="class-dispensations">
          <div>
            <h2 id="class-dispensations" className="font-semibold">
              Dispensasi siswa kelas {homeroomLabel}
            </h2>
            <p className="text-sm text-muted-foreground">
              Sebagai wali kelas, Anda melihat semua dispensasi untuk siswa kelas ini, termasuk yang dibuat guru lain. Jika ada yang
              keliru, hubungi pembuatnya atau Admin TU untuk membatalkan.
            </p>
          </div>
          <DispensationTable rows={classDispensations} showCreator canCancel={canCancel} />
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">{isAdmin ? "Dispensasi terbaru" : "Dispensasi yang Anda buat"}</h2>
        <DispensationTable rows={dispensations} showCreator={isAdmin} canCancel={canCancel} />
      </section>
    </div>
  );
}

function DispensationTable({
  rows,
  showCreator,
  canCancel,
}: {
  rows: Dispensation[];
  showCreator: boolean;
  canCancel: (d: Dispensation) => boolean;
}) {
  return (
    <div className="surface overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Siswa</TableHead>
            <TableHead>Tanggal</TableHead>
            <TableHead>{showCreator ? "Kegiatan dan pembuat" : "Kegiatan"}</TableHead>
            <TableHead>Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && <EmptyRow colSpan={4}>Belum ada dispensasi.</EmptyRow>}
          {rows.map((d) => (
            <TableRow key={d.id}>
              <TableCell>
                <span className="font-medium">{d.student.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {d.student.nis} · {d.student.className}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatLeaveRange(d.dateFrom, d.dateTo)}</TableCell>
              <TableCell className="max-w-xs whitespace-normal">
                {d.reason}
                {/* Di bawah kegiatan, bukan kolom sendiri, agar tetap terlihat di layar HP tanpa digeser. */}
                {showCreator && (
                  <span className="mt-0.5 block text-sm text-muted-foreground">Dibuat oleh {d.createdByName ?? "-"}</span>
                )}
              </TableCell>
              <TableCell>
                {canCancel(d) && (
                  <ConfirmActionButton action={cancelDispensation.bind(null, d.id)} label="Batalkan" confirmLabel="Batalkan dispensasi ini?" />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
