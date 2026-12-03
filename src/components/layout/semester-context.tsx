// Semester berjalan di header (I4-02, D-09), supaya Admin TU dan Guru BK tahu data semester mana
// yang sedang dipakai. Saat libur antarsemester, yang ditampilkan adalah semester berikutnya.
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { formatDay, isoDate, pickCurrent, rangeCovers, semesterLabel } from "@/lib/academic";
import { getSemesters } from "@/lib/queries/academic";
import { schoolNow } from "@/lib/attendance/server";
import { cn } from "@/lib/utils";

export async function SemesterContext({ manageHref, className }: { manageHref?: string; className?: string }) {
  const semesters = await getSemesters();
  const today = schoolNow().date;
  const current = pickCurrent(semesters, today);
  const next = semesters.filter((s) => isoDate(s.startDate) > today).sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];

  let text: string;
  let warn = false;
  if (current && rangeCovers(current, today)) {
    text = semesterLabel(current);
  } else if (next) {
    text = `Libur semester · ${semesterLabel(next)} mulai ${formatDay(next.startDate)}`;
  } else if (current) {
    text = `${semesterLabel(current)} sudah berakhir`;
    warn = true;
  } else {
    text = "Tahun ajaran belum diatur";
    warn = true;
  }

  const content = (
    <>
      <CalendarClock className="size-4 shrink-0" aria-hidden />
      <span data-testid="semester-context">{text}</span>
    </>
  );
  const style = cn("inline-flex items-center gap-2 text-sm", warn ? "font-medium text-destructive" : "text-muted-foreground", className);
  return warn && manageHref ? (
    <Link href={manageHref} className={cn(style, "underline underline-offset-4")}>
      {content}
    </Link>
  ) : (
    <p className={style}>{content}</p>
  );
}
