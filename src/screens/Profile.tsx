import { useState } from "react";
import { Status, TagInput } from "../components/ui";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";
import type { Me } from "../lib/types";
import type { User } from "@supabase/supabase-js";
import { RESTRICTIONS } from "./Setup";

// Anonymous users can turn this device's kitchen into a normal account: email first, then a password.
// Email confirmation is off in this project, so the email takes effect straight away.
function SaveAccount({ onUseExisting }: { onUseExisting: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const addr = email.trim();
    const { data, error } = await supabase.auth.updateUser({ email: addr });
    if (error) {
      setMsg({ kind: "error", text: /already/i.test(error.message) ? "That email already has a Pantri account. Use “I already have an account” to sign in to it." : error.message });
    } else if (data.user?.email !== addr) {
      setMsg({ kind: "ok", text: "Check your inbox and confirm your email, then come back here to set a password." });
    } else {
      const { error: pwError } = await supabase.auth.updateUser({ password });
      setMsg(pwError ? { kind: "error", text: pwError.message } : { kind: "ok", text: "Saved. Sign in with this email on any device." });
    }
    setBusy(false);
  }

  function useExisting() {
    if (confirm("Sign in to your saved account? The kitchen on this device stays here and won't move over.")) onUseExisting();
  }

  return (
    <form className="stack" onSubmit={save}>
      <p className="muted small">Right now Pantri knows you only on this device. Add an email and password to open your kitchen anywhere.</p>
      <label className="field">
        Email
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </label>
      <label className="field">
        Password
        <input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
      </label>
      {msg && <Status kind={msg.kind}>{msg.text}</Status>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save my account"}</button>
      <button type="button" className="btn" onClick={useExisting}>I already have an account</button>
    </form>
  );
}

export default function Profile({ me, onMe, user, onUseExisting }: { me: Me; onMe: (m: Me) => void; user: User; onUseExisting: () => void }) {
  const p = me.profile;
  const [name, setName] = useState(p.display_name ?? "");
  const [restrictions, setRestrictions] = useState<string[]>(p.diet.restrictions ?? []);
  const [dislikes, setDislikes] = useState<string[]>(p.diet.dislikes ?? []);
  const [notes, setNotes] = useState(p.diet.notes ?? "");
  const [alwaysHave, setAlwaysHave] = useState<string[]>(p.always_have);
  const [preferred, setPreferred] = useState<string[]>(p.preferred_sites);
  const [blocked, setBlocked] = useState<string[]>(p.blocked_sites);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const { profile } = await api.updateProfile({
        display_name: name,
        diet: { restrictions, dislikes, notes },
        always_have: alwaysHave,
        preferred_sites: preferred,
        blocked_sites: blocked,
      });
      onMe({ ...me, profile });
      setPreferred(profile.preferred_sites);
      setBlocked(profile.blocked_sites);
      setMsg({ kind: "ok", text: "Saved." });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
    setBusy(false);
  }

  async function resetTaste() {
    await api.resetTaste();
    onMe({ ...me, profile: { ...me.profile, taste_profile: {} } });
  }

  const t = p.taste_profile;
  const top = (m?: Record<string, number>) => Object.keys(m ?? {}).slice(0, 8);

  return (
    <div className="stack">
      <h1>Profile</h1>

      <section className="panel stack">
        <h2>Account</h2>
        <label className="field">
          Name
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {user.is_anonymous ? <SaveAccount onUseExisting={onUseExisting} /> : (
          <>
            <p className="muted small">Saved as {user.email}. Sign in with it on any device.</p>
            <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
          </>
        )}
      </section>

      <section className="panel stack">
        <h2>How you eat</h2>
        <div className="row-wrap">
          {RESTRICTIONS.map((r) => (
            <button key={r} type="button" className="chip" aria-pressed={restrictions.includes(r)}
              onClick={() => setRestrictions(restrictions.includes(r) ? restrictions.filter((x) => x !== r) : [...restrictions, r])}>
              {r}
            </button>
          ))}
        </div>
        <div className="stack-sm">
          <h3>Foods you'd rather avoid</h3>
          <TagInput label="Add a food you dislike" value={dislikes} onChange={setDislikes} placeholder="coriander, olives…" />
        </div>
        <label className="field">
          Notes
          <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </section>

      <section className="panel stack-sm">
        <h2>Always have</h2>
        <p className="muted small">Basics that recipes can assume, like salt and oil.</p>
        <TagInput label="Add an always-have item" value={alwaysHave} onChange={setAlwaysHave} placeholder="soy sauce" />
      </section>

      <section className="panel stack">
        <h2>Recipe sites</h2>
        <div className="stack-sm">
          <h3>Look here first</h3>
          <TagInput label="Add a preferred site" value={preferred} onChange={setPreferred} placeholder="bbcgoodfood.com" />
        </div>
        <div className="stack-sm">
          <h3>Never use</h3>
          <TagInput label="Add a blocked site" value={blocked} onChange={setBlocked} placeholder="example.com" />
        </div>
      </section>

      {msg && <Status kind={msg.kind}>{msg.text}</Status>}
      <button className="btn btn-primary btn-block" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>

      <section className="panel stack-sm">
        <h2>What Pantri has learned</h2>
        {t.cooked ? (
          <>
            <p className="muted small">From the {t.cooked} recipe{t.cooked === 1 ? "" : "s"} you've cooked. Only "I cooked this" teaches Pantri.</p>
            {top(t.ingredients).length > 0 && <p><strong>Ingredients:</strong> {top(t.ingredients).join(", ")}</p>}
            {top(t.cuisines).length > 0 && <p><strong>Cuisines:</strong> {top(t.cuisines).join(", ")}</p>}
            {top(t.flavours).length > 0 && <p><strong>Flavours:</strong> {top(t.flavours).join(", ")}</p>}
            <button className="btn btn-small btn-danger" style={{ alignSelf: "flex-start" }} onClick={resetTaste}>Forget this</button>
          </>
        ) : <p className="muted small">Nothing yet. Tap "I cooked this" on a recipe and Pantri starts learning what you like.</p>}
      </section>

      <p className="faint">Photos are read by {me.config.models.vision}; recipes are planned by {me.config.models.reasoning} and scored by {me.config.models.judging ?? me.config.models.reasoning}.</p>
    </div>
  );
}
