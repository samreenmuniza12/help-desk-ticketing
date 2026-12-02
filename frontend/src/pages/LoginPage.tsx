import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { StatusBadge } from "../components/badges";
import { Avatar } from "../components/Avatar";
import { Wordmark } from "../components/Logo";
import { Button, inputClass } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { messageOf } from "../lib/utils";

const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL as string | undefined;
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD as string | undefined;

function ThreadPreview() {
  return (
    <figure aria-hidden className="w-full max-w-md rounded-xl bg-white p-5 text-ink shadow-2xl shadow-black/30">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">VPN drops every 20 minutes</p>
        <StatusBadge status="resolved" />
      </div>
      <div className="mt-4 space-y-3 text-sm">
        <div className="flex gap-2.5">
          <Avatar name="Aoife Murphy" size="sm" />
          <p className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2">
            That client version has a known keep-alive bug. I have pushed the fix to your laptop. Restart and let me know.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Avatar name="Conor Walsh" size="sm" />
          <p className="rounded-lg border border-line px-3 py-2">Stable for two hours now. Thanks!</p>
        </div>
      </div>
    </figure>
  );
}

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (isRegister && name.trim().length < 2) return setError("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setError("Enter a valid email address.");
    if (isRegister && password.length < 8) return setError("Choose a password with at least 8 characters.");
    if (!password) return setError("Enter your password.");

    setSubmitting(true);
    try {
      if (isRegister) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section
        className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex"
        style={{ backgroundImage: "radial-gradient(60rem 30rem at 0% 0%, rgba(20,138,148,0.35), transparent 60%)" }}
      >
        <Wordmark tone="light" />
        <div className="space-y-8">
          <div>
            <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight">Every request, in one queue.</h2>
            <p className="mt-4 max-w-md text-lg text-brand-100">
              Raise an issue, follow the conversation and see the moment it is resolved. No more chasing people by email.
            </p>
          </div>
          <ThreadPreview />
        </div>
        <p className="text-sm text-brand-100/80">Built with React, TypeScript, Express and MongoDB.</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Wordmark />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{isRegister ? "Create your account" : "Sign in to Helpdesk"}</h1>
          <p className="mt-1 text-muted">
            {isRegister ? "It takes a few seconds." : "Use the email you signed up with."}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
                  Full name
                </label>
                <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
              </div>
            )}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
              {isRegister && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
            </div>

            {error && (
              <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">
                {error}
              </p>
            )}

            <Button type="submit" loading={submitting} className="w-full">
              {isRegister ? "Create account" : "Sign in"}
            </Button>
          </form>

          {DEMO_EMAIL && DEMO_PASSWORD && !isRegister && (
            <Button
              variant="secondary"
              className="mt-3 w-full"
              onClick={() => {
                setEmail(DEMO_EMAIL);
                setPassword(DEMO_PASSWORD);
                setError(null);
              }}
            >
              Fill in the demo account
            </Button>
          )}

          <p className="mt-6 text-sm text-muted">
            {isRegister ? "Already have an account?" : "New here?"}{" "}
            <button
              type="button"
              className="font-semibold text-brand-700 underline-offset-2 hover:underline"
              onClick={() => {
                setMode(isRegister ? "login" : "register");
                setError(null);
              }}
            >
              {isRegister ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
