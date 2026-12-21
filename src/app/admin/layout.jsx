import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { getAdminSession } from "@/lib/auth/session";

function SidebarFallback() {
  return (
    <aside
      aria-hidden="true"
      className="hidden w-[232px] shrink-0 border-r border-border bg-background-subtle md:sticky md:top-0 md:block md:h-screen"
    >
      <div className="h-14 border-b border-border" />
    </aside>
  );
}

async function AdminAuthGuard({ children }) {
  await connection();
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }
  return children;
}

export default function AdminLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-text md:flex-row">
      <Suspense fallback={<SidebarFallback />}>
        <AdminSidebar />
      </Suspense>
      <main className="flex-1 overflow-x-hidden px-5 py-8 sm:px-10 sm:py-10">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-[1160px] py-12 text-sm text-text-muted">
              Loading dashboard...
            </div>
          }
        >
          <AdminAuthGuard>{children}</AdminAuthGuard>
        </Suspense>
      </main>
    </div>
  );
}
