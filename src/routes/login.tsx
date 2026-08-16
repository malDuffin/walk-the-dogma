import { createFileRoute, Link } from "@tanstack/react-router";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-6 text-fg">
      <div className="w-full max-w-sm space-y-5 rounded-xl border border-border bg-surface p-7">
        <div className="space-y-1">
          <p className="font-mono text-xs tracking-[0.18em] text-muted uppercase">Central Dogma</p>
          <h1 className="font-display text-2xl tracking-tight">Sign in</h1>
          <p className="text-sm text-muted">Save is local. Sign-in is optional.</p>
        </div>
        {authEnabled ? (
          <div className="space-y-2">
            {GROK_PROVIDERS.map((p) => (
              <button
                key={p.providerId}
                type="button"
                onClick={() => signIn(p.providerId, { callbackURL: "/" })}
                className="w-full rounded-md border border-border bg-elevated px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface"
              >
                Continue with {p.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Sign-in is disabled.</p>
        )}
        <Link to="/" className="block text-center text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
          Back to the journey
        </Link>
      </div>
    </main>
  );
}
