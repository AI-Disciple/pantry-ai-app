import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { PixelFridge, Status } from "../components/ui";

export default function Auth() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg({ kind: "error", text: error.message === "Invalid login credentials" ? "That email and password don't match." : error.message });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        // `app: pantri` keeps this signup out of the other apps that share the Supabase project
        options: { data: { app: "pantri", display_name: name.trim() || undefined }, emailRedirectTo: location.origin },
      });
      if (error) setMsg({ kind: "error", text: error.message });
      else if (!data.session) setMsg({ kind: "ok", text: "Check your inbox and open the link to confirm your email, then sign in here." });
    }
    setBusy(false);
  }

  return (
    <div className="center-page">
      <form className="panel auth-card stack" onSubmit={submit}>
        <div className="row">
          <PixelFridge size={56} className="hero-fridge" />
          <div>
            <div className="wordmark">Pantri</div>
            <p className="muted small">Know what's in your kitchen. Cook it before it goes off.</p>
          </div>
        </div>
        <div className="segmented" role="group" aria-label="Account">
          <button type="button" aria-pressed={mode === "signin"} onClick={() => setMode("signin")}>Sign in</button>
          <button type="button" aria-pressed={mode === "signup"} onClick={() => setMode("signup")}>Create account</button>
        </div>
        {mode === "signup" && (
          <label className="field">
            Your name <span className="hint">(optional)</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
          </label>
        )}
        <label className="field">
          Email
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="field">
          Password
          <input className="input" type="password" required minLength={8} value={password}
            onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signin" ? "current-password" : "new-password"} />
        </label>
        {msg && <Status kind={msg.kind}>{msg.text}</Status>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
    </div>
  );
}
