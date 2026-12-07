import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { signInWithPassword, signUpWithPassword } from "@/lib/auth-actions";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — OmniFlow" },
      { name: "description", content: "Sign in to your OmniFlow organizational brain and see every promise in flight." },
      { property: "og:title", content: "Sign in — OmniFlow" },
      { property: "og:description", content: "Access your OmniFlow command center." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/command", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const r = await signUpWithPassword(email, password, window.location.origin);
        if (r.error) throw new Error(r.error);
        if (r.needsConfirmation) {
          setSent(true);
          return;
        }
      } else {
        const r = await signInWithPassword(email, password);
        if (r.error) throw new Error(r.error);
      }
      navigate({ to: "/command", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid-field flex min-h-screen items-center justify-center bg-background px-4">
      <div className="panel w-full max-w-md p-8">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <span className="live-dot inline-block h-2 w-2 rounded-full bg-primary" />
          <span className="font-display text-lg font-bold">OmniFlow</span>
        </Link>

        {sent ? (
          <div>
            <h1 className="text-xl font-bold">Check your email</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              We sent a confirmation link to {email}. Open it to activate your workspace.
            </p>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold">
              {mode === "signin" ? "Enter the command center" : "Create your workspace"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your organization's promises, risks and alignment in one live view.
            </p>

            <form onSubmit={submit} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-ring"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {busy ? "Working…" : mode === "signin" ? "Sign in" : "Create workspace"}
              </button>
            </form>

            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="mt-5 w-full text-center text-sm text-muted-foreground hover:text-foreground"
            >
              {mode === "signin" ? "No account yet? Create one" : "Already have an account? Sign in"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
