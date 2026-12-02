import { Suspense } from "react";
import { AdminShell } from "@/components/layout/admin-shell";
import { MobileShell } from "@/components/layout/mobile-shell";
import { ShellFallback } from "@/components/layout/shell-fallback";
import { requireUser } from "@/lib/dal";
import { getTeacherContext } from "@/lib/homeroom";

/** Halaman akun dipakai semua peran, jadi tampilannya mengikuti layout peran pengguna (PU-12). */
export default function AkunLayout({ children }: LayoutProps<"/akun">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  // Selama password awal belum diganti, menu disembunyikan karena halaman lain belum bisa dibuka.
  if (user.mustChangePassword) {
    return (
      <MobileShell user={user} showNav={false}>
        {children}
      </MobileShell>
    );
  }

  switch (user.role) {
    case "ADMIN":
    case "COUNSELOR":
      return <AdminShell user={user}>{children}</AdminShell>;
    case "TEACHER": {
      const ctx = await getTeacherContext(user.id);
      return (
        <MobileShell user={user} features={ctx?.homeroomClasses.length ? ["homeroom"] : []}>
          {children}
        </MobileShell>
      );
    }
    default:
      return <MobileShell user={user}>{children}</MobileShell>;
  }
}
