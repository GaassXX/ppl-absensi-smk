import { Suspense } from "react";
import { MobileShell } from "@/components/layout/mobile-shell";
import { ShellFallback } from "@/components/layout/shell-fallback";
import { requireTeacher } from "@/lib/homeroom";

export default function GuruLayout({ children }: LayoutProps<"/guru">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  const { user, homeroomClasses } = await requireTeacher();
  // Menu "Kelas Saya" dan "Izin" hanya untuk guru yang menjadi wali kelas (MD-04, MD-05).
  return (
    <MobileShell user={user} features={homeroomClasses.length ? ["homeroom"] : []}>
      {children}
    </MobileShell>
  );
}
