import { DispensationManager } from "@/components/attendance/dispensation-manager";
import { requireTeacher } from "@/lib/homeroom";
import { getDispensationPageData } from "@/lib/queries/dispensation";

/** MD-06: guru (misalnya pembina lomba) membuat dispensasi untuk siswa. */
export default async function TeacherDispensationPage({ searchParams }: PageProps<"/guru/dispensasi">) {
  const { user } = await requireTeacher();
  const data = await getDispensationPageData((await searchParams).kelas, user.id);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Dispensasi</h1>
        <p className="text-sm text-muted-foreground">
          Untuk siswa yang meninggalkan pelajaran karena kegiatan sekolah, misalnya lomba, tugas OSIS, atau paskibra.
        </p>
      </div>
      <DispensationManager basePath="/guru/dispensasi" {...data} currentUserId={user.id} isAdmin={false} />
    </div>
  );
}
