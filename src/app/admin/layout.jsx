import { Suspense } from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";

function SidebarFallback() {
  return (
    <aside
      aria-hidden="true"
      className="hidden w-[228px] shrink-0 border-r border-border bg-background-subtle md:block"
    >
      <div className="h-14 border-b border-border" />
    </aside>
  );
}

export default function AdminLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-text md:flex-row">
      <Suspense fallback={<SidebarFallback />}>
        <AdminSidebar />
      </Suspense>
      <main className="flex-1 overflow-x-hidden px-5 py-8 sm:px-10 sm:py-10">
        {children}
      </main>
    </div>
  );
}
