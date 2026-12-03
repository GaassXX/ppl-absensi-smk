import { Suspense } from "react";
import { AdminShell } from "@/components/layout/admin-shell";
import { ShellFallback } from "@/components/layout/shell-fallback";
import { SemesterContext } from "@/components/layout/semester-context";
import { requireRole } from "@/lib/dal";

export default function BkLayout({ children }: LayoutProps<"/bk">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  const user = await requireRole("COUNSELOR");
  return (
    <AdminShell user={user} context={<SemesterContext />}>
      {children}
    </AdminShell>
  );
}
