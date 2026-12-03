import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/brand";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { StudentHistory } from "@/components/attendance/student-history";
import { cn } from "@/lib/utils";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { getStudentReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";
import { getStudentClassOn } from "@/lib/queries/academic";

/** FR-14: orang tua memantau riwayat kehadiran anaknya sendiri. */
export default async function ParentHomePage({ searchParams }: PageProps<"/orang-tua">) {
  const user = await requireRole("PARENT");
  const children = await prisma.student.findMany({
    where: { parent: { userId: user.id } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  const sp = await searchParams;
  const { from, to } = parsePeriod(sp.dari, sp.sampai, schoolNow().date);

  if (children.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Halo, {user.name}</h1>
        <p className="text-sm text-muted-foreground">
          Akun Anda belum terhubung dengan data siswa. Hubungi Admin TU sekolah untuk menghubungkan akun ke anak Anda.
        </p>
      </div>
    );
  }

  // Hanya anak yang terhubung ke akun ini yang boleh dibuka (skenario uji no. 12).
  const requested = typeof sp.anak === "string" ? Number(sp.anak) : children[0].id;
  const child = children.find((c) => c.id === requested);
  if (!child) notFound();

  const [report, currentClass] = await Promise.all([getStudentReport(child.id, from, to), getStudentClassOn(child.id)]);
  if (!report) notFound();

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">Halo, {user.name}</h1>
        <p className="text-sm text-muted-foreground">Riwayat kehadiran anak Anda.</p>
      </div>

      {children.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="Pilih anak">
          {children.map((c) => (
            <Link
              key={c.id}
              href={`/orang-tua?anak=${c.id}&dari=${from}&sampai=${to}`}
              aria-current={c.id === child.id ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                c.id === child.id
                  ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                  : "bg-card hover:bg-muted",
              )}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="surface flex items-center gap-3 p-4">
        <Avatar name={child.name} className="size-11 text-sm" />
        <div className="min-w-0">
          <h2 className="truncate font-semibold" data-testid="child-name">
            {child.name}
          </h2>
          <p className="text-sm text-muted-foreground">{currentClass ? `Kelas ${currentClass.name}` : "Tidak terdaftar di kelas"}</p>
        </div>
      </div>

      <PeriodFilter from={from} to={to} hidden={{ anak: String(child.id) }} />
      <StudentHistory report={report} />
    </div>
  );
}
