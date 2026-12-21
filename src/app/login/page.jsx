import { LoginForm } from "@/components/auth/login-form";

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
        <LoginForm />
      </section>
    </main>
  );
}
