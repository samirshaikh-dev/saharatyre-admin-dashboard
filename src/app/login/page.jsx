export const metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background p-4">
      <section className="w-full max-w-sm rounded-xl border border-border bg-surface p-6">
        <h1 className="text-xl font-bold tracking-tight text-text">
          SaharaTyre Admin
        </h1>
        <p className="mt-1 text-xs text-text-muted">
          Sign in with your Vapi shop admin credentials.
        </p>

        <form className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Email
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="admin@saharatyre.in"
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-text placeholder:text-text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-medium text-text-muted"
            >
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-text placeholder:text-text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <button
            type="submit"
            className="h-10 w-full rounded-lg bg-primary text-sm font-medium text-on-primary transition-colors hover:bg-primary-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Sign In
          </button>
        </form>
      </section>
    </main>
  );
}
