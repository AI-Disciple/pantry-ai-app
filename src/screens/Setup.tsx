import { useState } from "react";
import AddFlow from "../components/AddFlow";
import { PixelFridge, Status, TagInput } from "../components/ui";
import { api } from "../lib/api";
import type { Me, Profile } from "../lib/types";

export const RESTRICTIONS = [
  "vegetarian", "vegan", "pescatarian", "no pork", "no beef", "halal", "kosher",
  "gluten-free", "dairy-free", "nut allergy", "low carb",
];

/** First-run setup: diet, current kitchen, always-have list, recipe sites. Each step saves as you go. */
export default function Setup({ me, onProfile }: { me: Me; onProfile: (p: Profile) => void }) {
  const p = me.profile;
  const [step, setStep] = useState(p.setup_step);
  const [restrictions, setRestrictions] = useState<string[]>(p.diet.restrictions ?? []);
  const [dislikes, setDislikes] = useState<string[]>(p.diet.dislikes ?? []);
  const [notes, setNotes] = useState(p.diet.notes ?? "");
  const [alwaysHave, setAlwaysHave] = useState<string[]>(p.always_have);
  const [preferred, setPreferred] = useState<string[]>(p.preferred_sites);
  const [blocked, setBlocked] = useState<string[]>(p.blocked_sites);
  const [kitchenSaved, setKitchenSaved] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function next(patch: Partial<Profile>) {
    setBusy(true);
    setError(null);
    try {
      const { profile } = await api.updateProfile({ ...patch, setup_step: step + 1 });
      if (profile.setup_step >= 4) onProfile(profile);
      setStep(profile.setup_step);
      window.scrollTo(0, 0);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const name = p.display_name ? `, ${p.display_name}` : "";

  return (
    <div className="main" style={{ paddingBottom: 48 }}>
      <div className="stack">
        <div className="row">
          <PixelFridge size={40} />
          <span className="wordmark">Pantri</span>
        </div>
        <div className="progress" aria-label={`Step ${step + 1} of 4`}>
          {[0, 1, 2, 3].map((i) => <span key={i} className={i <= step ? "on" : ""} />)}
        </div>

        {step === 0 && (
          <div className="stack">
            <h1>Welcome{name}. How do you eat?</h1>
            <p className="muted">Recipes will follow these rules. You can change them later in your profile.</p>
            <div className="panel stack">
              <div className="stack-sm">
                <h3>Restrictions</h3>
                <div className="row-wrap">
                  {RESTRICTIONS.map((r) => (
                    <button key={r} type="button" className="chip" aria-pressed={restrictions.includes(r)}
                      onClick={() => setRestrictions(restrictions.includes(r) ? restrictions.filter((x) => x !== r) : [...restrictions, r])}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="stack-sm">
                <h3>Foods you'd rather avoid</h3>
                <TagInput label="Add a food you dislike" value={dislikes} onChange={setDislikes} placeholder="coriander, olives…" />
              </div>
              <label className="field">
                Anything else <span className="hint">(optional)</span>
                <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Cooking for two, mostly quick weeknight meals" />
              </label>
            </div>
            {error && <Status kind="error">{error}</Status>}
            <button className="btn btn-primary btn-block" disabled={busy}
              onClick={() => next({ diet: { restrictions, dislikes, notes } })}>Continue</button>
          </div>
        )}

        {step === 1 && (
          <div className="stack">
            <h1>What's in your kitchen right now?</h1>
            <p className="muted">Take a photo of your fridge or shelves, or type a quick list. You'll check everything before it's saved.</p>
            {kitchenSaved != null ? (
              <>
                <Status kind="ok">Saved {kitchenSaved} item{kitchenSaved === 1 ? "" : "s"}.</Status>
                <div className="row">
                  <button className="btn" onClick={() => setKitchenSaved(null)}>Add more</button>
                  <button className="btn btn-primary grow" disabled={busy} onClick={() => next({})}>Continue</button>
                </div>
              </>
            ) : (
              <>
                <AddFlow setup initialMode="shelf" modes={["shelf", "manual"]} onSaved={(items) => setKitchenSaved(items.length)} />
                <button className="btn btn-quiet" disabled={busy} onClick={() => next({})}>Skip for now</button>
              </>
            )}
            {error && <Status kind="error">{error}</Status>}
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            <h1>What do you always have?</h1>
            <p className="muted">
              Recipes can assume these basics without listing them as missing. They still count as normal items if you add them.
              Special spices like cinnamon or nutmeg are better tracked as items.
            </p>
            <div className="panel">
              <TagInput label="Add an always-have item" value={alwaysHave} onChange={setAlwaysHave} placeholder="soy sauce, butter…" />
            </div>
            {error && <Status kind="error">{error}</Status>}
            <button className="btn btn-primary btn-block" disabled={busy} onClick={() => next({ always_have: alwaysHave })}>Continue</button>
          </div>
        )}

        {step === 3 && (
          <div className="stack">
            <h1>Favourite recipe sites?</h1>
            <p className="muted">Optional. Pantri looks there first, then searches the wider web. Blocked sites are never used.</p>
            <div className="panel stack">
              <div className="stack-sm">
                <h3>Look here first</h3>
                <TagInput label="Add a preferred site" value={preferred} onChange={setPreferred} placeholder="bbcgoodfood.com" />
              </div>
              <div className="stack-sm">
                <h3>Never use</h3>
                <TagInput label="Add a blocked site" value={blocked} onChange={setBlocked} placeholder="example.com" />
              </div>
            </div>
            {error && <Status kind="error">{error}</Status>}
            <button className="btn btn-primary btn-block" disabled={busy}
              onClick={() => next({ preferred_sites: preferred, blocked_sites: blocked })}>Finish setup</button>
          </div>
        )}
      </div>
    </div>
  );
}
