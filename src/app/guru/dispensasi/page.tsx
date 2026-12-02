import { DispensationManager } from "@/components/attendance/dispensation-manager";
import { requireTeacher } from "@/lib/homeroom";
import { getDispensationPageData } from "@/lib/queries/dispensation";
import { classLabel } from "@/lib/attendance/source";

/**
 * MD-06: guru (misalnya pembina lomba) membuat dispensasi untuk siswa kelas mana pun (D-01).
 * Wali kelas juga melihat semua dispensasi siswa kelasnya beserta pembuatnya (PU-15).
 */
export default async function TeacherDispensationPage({ searchParams }: PageProps<"/guru/dispensasi">) {
  const { user, homeroomClasses } = await requireTeacher();
  const data = await getDispensationPageData((await searchParams).kelas, { createdBy: user.id, homeroomClasses });
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Dispensasi</h1>
        <p className="text-sm text-muted-foreground">
          Untuk siswa yang meninggalkan pelajaran karena kegiatan sekolah, misalnya lomba, tugas OSIS, atau paskibra. Semua guru bisa
          membuat dispensasi untuk siswa kelas mana pun, misalnya guru pembina kegiatan. Wali kelas siswa dan Admin TU melihat
          dispensasi ini beserta nama pembuatnya.
        </p>
      </div>
      <DispensationManager
        basePath="/guru/dispensasi"
        {...data}
        homeroomLabel={homeroomClasses.length ? classLabel(homeroomClasses) : undefined}
        currentUserId={user.id}
        isAdmin={false}
      />
    </div>
  );
}
