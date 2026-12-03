import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, ArrowRight, KeyRound, Loader2, Lock, Mail, ScrollText, ShieldCheck } from "lucide-react";
import GoogleIcon from "@/components/GoogleIcon";
import VenusShieldLogo from "@/components/brand/VenusShieldLogo";
import MfaFlow from "@/components/MfaFlow";
import { MfaScreen } from "@/components/MfaParts";
import { loginWithMfa } from "@/lib/authMfa";
import { signInWithProvider } from "@/lib/authMfaFlow";
import { safeReturnTo } from "@/lib/authReturnTo";

const PILLARS = [
  { icon: ShieldCheck, title: "Every agent gets a passport", body: "Identity, systems and limits recorded before an agent can act." },
  { icon: KeyRound, title: "Every action is evaluated", body: "Policy decides allow, approval or block — with the reasoning kept." },
  { icon: ScrollText, title: "Every decision is auditable", body: "A complete trail of who approved what, and why." },
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const returnTo = safeReturnTo();

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        setChallenge(result);
        return;
      }
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Unable to sign in with those details.");
      setLoading(false);
    }
  };

  const google = () => {
    setError("");
    signInWithProvider("google", returnTo).catch((err) => setError(err.message || "Google sign-in is unavailable."));
  };

  // A second factor is required: the platform's MFA flow finishes the sign-in.
  if (challenge) {
    return (
      <MfaScreen>
        <MfaFlow challenge={challenge} returnTo={returnTo} />
      </MfaScreen>
    );
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="vs-hero hidden flex-col justify-between border-r border-border p-12 lg:flex">
        <VenusShieldLogo size="lg" />
        <div className="max-w-md">
          <p className="vs-eyebrow text-primary/80">Agent governance platform</p>
          <h2 className="mt-3 font-heading text-[34px] font-bold leading-[1.15] tracking-tight text-foreground">
            Control before action.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Venus Shield sits between your AI agents and the systems they touch, so no autonomous action reaches the
            business without a human-approved boundary.
          </p>
          <ul className="mt-8 space-y-5">
            {PILLARS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-primary/25 bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-medium text-foreground">{title}</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground/70">
          Venus Shield · Governed autonomy
        </p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <VenusShieldLogo size="md" />
          </div>

          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">Sign in</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Access your governance console.</p>

          <Button variant="outline" className="mt-6 h-11 w-full text-sm font-medium" onClick={google}>
            <GoogleIcon className="mr-2 h-5 w-5" />
            Continue with Google
          </Button>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          {error && (
            <div role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-blocked/30 bg-blocked/10 px-3 py-2.5 text-sm text-blocked">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="you@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-11 pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 pl-10"
                  required
                />
              </div>
            </div>

            <Button type="submit" className="h-11 w-full font-semibold" disabled={loading}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Signing in…</> : <>Sign in <ArrowRight className="ml-1 h-4 w-4" /></>}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            New to Venus Shield?{" "}
            <Link
              to={"/register" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")}
              className="font-medium text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}