import { useState } from "react";
import { Status, TagInput } from "../components/ui";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";
import type { Me } from "../lib/types";
import { RESTRICTIONS } from "./Setup";

export default function Profile({ me, onMe }: { me: Me; onMe: (m: Me) => void }) {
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
        <p className="muted small">Signed in as {me.email}</p>
        <label className="field">
          Name
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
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

      <p className="faint">Photos are read by {me.config.models.vision}; recipes are planned and scored by {me.config.models.reasoning}.</p>
    </div>
  );
}
