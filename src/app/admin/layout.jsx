export default function AdminLayout({ children }) {
  return (
    <div className="min-h-screen bg-background text-text flex flex-col">
      <header className="border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span className="text-lg font-bold tracking-tight text-text">
            SaharaTyre Admin
          </span>
          <span className="text-xs font-medium text-text-muted">
            Vapi Inventory
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
