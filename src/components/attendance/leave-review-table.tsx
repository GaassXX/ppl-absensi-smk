import Link from "next/link";
import type { LeaveStatus, LeaveType } from "@/generated/prisma/enums";
import { EmptyRow } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { LEAVE_TYPE_LABEL, LeaveStatusBadge, formatLeaveRange } from "@/components/attendance/leave-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { config } from "@/lib/config";
import type { FormState } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/time";

export const LEAVE_TABS: { value: LeaveStatus; label: string }[] = [
  { value: "PENDING", label: "Menunggu" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
];

export function parseLeaveTab(status: unknown): LeaveStatus {
  return LEAVE_TABS.find((t) => t.value === status)?.value ?? "PENDING";
}

type LeaveRow = {
  id: number;
  type: LeaveType;
  status: LeaveStatus;
  dateFrom: Date;
  dateTo: Date;
  reason: string;
  createdAt: Date;
  student: { name: string; nis: string; className: string };
  reviewer: { username: string } | null;
};

/** Tab status dan tabel pengajuan izin/sakit. Dipakai Admin TU dan wali kelas (MD-05). */
export function LeaveReviewTable({
  leaves,
  current,
  pendingCount,
  basePath,
  review,
  homeroomByClass,
}: {
  leaves: LeaveRow[];
  current: LeaveStatus;
  pendingCount: number;
  basePath: string;
  review: (leaveId: number, decision: "APPROVED" | "REJECTED") => Promise<FormState>;
  /** Untuk Admin TU: nama wali kelas per kelas, agar terlihat siapa yang seharusnya mengonfirmasi. */
  homeroomByClass?: Map<string, string>;
}) {
  const columns = homeroomByClass ? 6 : 5;
  return (
    <>
      <nav className="mb-4 flex gap-1" aria-label="Filter status">
        {LEAVE_TABS.map((t) => (
          <Link
            key={t.value}
            href={`${basePath}?status=${t.value}`}
            aria-current={t.value === current ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium",
              t.value === current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
            )}
          >
            {t.label}
            {t.value === "PENDING" && pendingCount > 0 && ` (${pendingCount})`}
          </Link>
        ))}
      </nav>
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Siswa</TableHead>
              {homeroomByClass && <TableHead>Wali kelas</TableHead>}
              <TableHead>Jenis</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead>Alasan</TableHead>
              <TableHead>{current === "PENDING" ? "Aksi" : "Status"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leaves.length === 0 && <EmptyRow colSpan={columns}>Tidak ada pengajuan.</EmptyRow>}
            {leaves.map((l) => (
              <TableRow key={l.id}>
                <TableCell>
                  <span className="font-medium">{l.student.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {l.student.nis} · {l.student.className}
                  </span>
                </TableCell>
                {homeroomByClass && (
                  <TableCell className="text-muted-foreground">{homeroomByClass.get(l.student.className) ?? "Belum diatur"}</TableCell>
                )}
                <TableCell>{LEAVE_TYPE_LABEL[l.type]}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatLeaveRange(l.dateFrom, l.dateTo)}
                  <span className="block text-xs text-muted-foreground">
                    diajukan {formatDate(l.createdAt, config.timezone, { weekday: undefined, month: "short", year: undefined })}
                  </span>
                </TableCell>
                <TableCell className="max-w-xs whitespace-normal">{l.reason}</TableCell>
                <TableCell>
                  {current === "PENDING" ? (
                    <div className="flex flex-col gap-2">
                      <ConfirmActionButton action={review.bind(null, l.id, "APPROVED")} label="Setujui" variant="default" />
                      <ConfirmActionButton action={review.bind(null, l.id, "REJECTED")} label="Tolak" confirmLabel="Tolak pengajuan ini?" variant="outline" />
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <LeaveStatusBadge status={l.status} />
                      {l.reviewer && <span className="text-xs text-muted-foreground">oleh {l.reviewer.username}</span>}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
