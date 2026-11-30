import { Badge } from "@/components/ui/badge";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import type { CounselingStatus } from "@/generated/prisma/enums";
import type { FormState } from "@/lib/forms";
import { formatLeaveRange } from "@/components/attendance/leave-badge";

export const COUNSELING_STATUS_LABEL: Record<CounselingStatus, string> = { DIPROSES: "Dalam proses", SELESAI: "Selesai" };

type Note = { id: number; date: Date; note: string; status: CounselingStatus; counselor: { name: string } };

/** MD-10: catatan tindak lanjut BK. Hanya ditampilkan untuk Guru BK dan wali kelas siswa. */
export function CounselingNotes({
  notes,
  setStatus,
}: {
  notes: Note[];
  /** Hanya untuk Guru BK: mengubah status catatan. */
  setStatus?: (noteId: number, status: CounselingStatus) => Promise<FormState>;
}) {
  if (notes.length === 0) return <p className="text-sm text-muted-foreground">Belum ada catatan tindak lanjut BK.</p>;
  return (
    <ul className="flex flex-col gap-2" data-testid="counseling-notes">
      {notes.map((n) => (
        <li key={n.id} className="surface flex flex-col gap-2 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">
              {formatLeaveRange(n.date, n.date)} · {n.counselor.name}
            </span>
            <Badge variant={n.status === "SELESAI" ? "success" : "warning"}>{COUNSELING_STATUS_LABEL[n.status]}</Badge>
          </div>
          <p className="whitespace-pre-line">{n.note}</p>
          {setStatus && (
            <ConfirmActionButton
              action={setStatus.bind(null, n.id, n.status === "SELESAI" ? "DIPROSES" : "SELESAI")}
              label={n.status === "SELESAI" ? "Buka kembali" : "Tandai selesai"}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
