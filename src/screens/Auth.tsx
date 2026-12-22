import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { PixelFridge, Status } from "../components/ui";

// First screen for anyone without a session. Nothing is created until they pick an option.
// Someone already using Pantri without an account only gets the sign-in form here (onBack is set).
export default function Auth({ error, onStart, onBack, onSignedIn }: {
  error?: string | null;
  onStart?: () => Promise<void>;
  onBack?: () => void;
  onSignedIn: () => void;
}) {
  const [mode, setMode] = useState<"choose" | "signup" | "signin">(onBack ? "signin" : "choose");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const signup = mode === "signup";

  function go(next: typeof mode) {
    setMsg(null);
    setMode(next);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (signup) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // `app: pantri` keeps this signup out of the other apps that share the Supabase project
        options: { data: { app: "pantri" }, emailRedirectTo: location.origin },
      });
      if (error) setMsg({ kind: "error", text: /already/i.test(error.message) ? "That email already has an account. Go back and sign in instead." : error.message });
      else if (!data.session) {
        setMode("signin");
        setMsg({ kind: "ok", text: "Check your inbox and open the link to confirm your email, then sign in here." });
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setMsg({ kind: "error", text: error.message === "Invalid login credentials" ? "That email and password don't match." : error.message });
      else onSignedIn();
    }
    setBusy(false);
  }

  async function start() {
    setBusy(true);
    await onStart?.();
    setBusy(false);
  }

  return (
    <div className="center-page">
      <div className="panel auth-card stack">
        <div className="row">
          <PixelFridge size={56} className="hero-fridge" />
          <div>
            <div className="wordmark">Pantri</div>
            <p className="muted small">Know what's in your kitchen. Cook it before it goes off.</p>
          </div>
        </div>
        {mode === "choose" ? (
          <>
            {error && <Status kind="error">{error}</Status>}
            <button className="btn btn-primary btn-block" disabled={busy} onClick={() => go("signup")}>Create an account</button>
            <button className="btn btn-block" disabled={busy} onClick={start}>{busy ? "One moment…" : "Use Pantri without an account"}</button>
            <p className="muted small">Without an account, your kitchen only opens in this browser. You can add an email later.</p>
            <button className="btn btn-quiet btn-block" disabled={busy} onClick={() => go("signin")}>I already have an account</button>
          </>
        ) : (
          <form className="stack" onSubmit={submit}>
            <label className="field">
              Email
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
            <label className="field">
              Password
              <input className="input" type="password" required minLength={8} value={password}
                onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? "new-password" : "current-password"} />
            </label>
            {msg && <Status kind={msg.kind}>{msg.text}</Status>}
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "One moment…" : signup ? "Create account" : "Sign in"}</button>
            <button type="button" className="btn btn-quiet btn-block" disabled={busy} onClick={onBack ?? (() => go("choose"))}>
              {onBack ? "Back to my kitchen" : "Back"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
