import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { PixelFridge, Status } from "../components/ui";

// Shown only when someone asks to sign in to a saved account, after signing out, or if starting
// without an account failed. Everyone else goes straight into the app as an anonymous user.
export default function Auth({ error, onStart, onBack, onSignedIn }: {
  error?: string | null;
  onStart?: () => Promise<void>;
  onBack?: () => void;
  onSignedIn: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMsg(error.message === "Invalid login credentials" ? "That email and password don't match." : error.message);
    else onSignedIn();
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
        {error && <Status kind="error">{error}</Status>}
        {onStart && <button className="btn btn-primary btn-block" disabled={busy} onClick={start}>Start without an account</button>}
        {onBack && <button className="btn btn-block" onClick={onBack}>Back to my kitchen</button>}
        <form className="stack" onSubmit={submit}>
          <p className="muted small">Saved your kitchen with an email? Sign in to get it back.</p>
          <label className="field">
            Email
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="field">
            Password
            <input className="input" type="password" required minLength={8} value={password}
              onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </label>
          {msg && <Status kind="error">{msg}</Status>}
          <button className="btn btn-block" disabled={busy}>{busy ? "One moment…" : "Sign in"}</button>
        </form>
      </div>
    </div>
  );
}
