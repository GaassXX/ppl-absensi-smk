import { PageHeader } from "@/components/page-header";
import { DispensationManager } from "@/components/attendance/dispensation-manager";
import { requireRole } from "@/lib/dal";
import { getDispensationPageData } from "@/lib/queries/dispensation";

/** MD-06: Admin TU membuat dan meninjau semua dispensasi. */
export default async function AdminDispensationPage({ searchParams }: PageProps<"/admin/dispensasi">) {
  const admin = await requireRole("ADMIN");
  const data = await getDispensationPageData((await searchParams).kelas);
  return (
    <>
      <PageHeader
        title="Dispensasi"
        description="Siswa yang mengikuti kegiatan sekolah (lomba, OSIS, paskibra, PKL) tidak dihitung alpa. Dispensasi bisa dibuat semua guru atau Admin TU dan langsung berlaku. Wali kelas melihat dispensasi untuk kelasnya beserta nama pembuatnya."
      />
      <DispensationManager basePath="/admin/dispensasi" {...data} currentUserId={admin.id} isAdmin />
    </>
  );
}
