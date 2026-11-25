import { useEffect, useState } from "react";
import { Icon, Status, Working } from "../components/ui";
import { api } from "../lib/api";
import { go } from "../lib/router";
import type { Recipe } from "../lib/types";

export default function RecipeDetail({ id }: { id: string }) {
  const [r, setR] = useState<Recipe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [cooked, setCooked] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);

  // opening a recipe counts as touching it, so it isn't pruned as "untouched"
  useEffect(() => { api.openRecipe(id).then(setR).catch((e) => setError(e.message)); }, [id]);

  if (!r) return error ? <Status kind="error">{error}</Status> : <Working>Loading recipe…</Working>;

  const missing = r.missing_now ?? r.missing;
  const shopping = r.missing.length ? r.missing : missing;

  async function copyList() {
    const text = shopping.map((m) => `- ${m}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Couldn't copy. Select the list and copy it by hand.");
    }
  }

  async function act(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setError(null);
    try { await fn(); } catch (e) { setError((e as Error).message); }
    setBusy(null);
  }

  return (
    <article className="stack">
      <div className="row">
        <button className="icon-btn" aria-label="Back to recipes" onClick={() => go("/recipes")}><Icon name="back" /></button>
        <span className="faint">{r.section === "cook_now" ? "Cook now" : "Idea"}</span>
      </div>
      {r.image_url && <img className="recipe-hero" src={r.image_url} alt="" referrerPolicy="no-referrer" />}
      <div className="stack-sm">
        <h1>{r.title}</h1>
        <p className="muted small">
          {[r.servings && `Serves ${r.servings.replace(/^serves\s*/i, "")}`, r.total_time, r.cuisine].filter(Boolean).join(" · ")}
        </p>
        {r.summary && <p>{r.summary}</p>}
        <a href={r.source_url} target="_blank" rel="noopener noreferrer" className="row small" style={{ gap: 6 }}>
          <span style={{ width: 18, height: 18, display: "inline-flex" }}><Icon name="link" /></span>
          See the original on {r.source_site ?? "the web"}
        </a>
      </div>

      {cooked && (
        <Status kind="ok">
          Enjoy! Your kitchen is updated{cooked.length ? `: ${cooked.join("; ")}` : "."}
        </Status>
      )}
      {error && <Status kind="error">{error}</Status>}

      <div className="row-wrap">
        <button className="btn btn-primary" disabled={!!busy} onClick={() => act("cook", async () => {
          const res = await api.cooked(r.id);
          setCooked(res.changes);
          setR(await api.openRecipe(r.id));
        })}>
          <Icon name="check" /> {busy === "cook" ? "Updating kitchen…" : "I cooked this"}
        </button>
        <button className="btn" disabled={!!busy} aria-pressed={r.saved}
          onClick={() => act("save", async () => setR(await api.saveRecipe(r.id, !r.saved)))}>
          <Icon name="bookmark" /> {r.saved ? "Saved" : "Save"}
        </button>
        <button className="btn btn-danger" disabled={!!busy}
          onClick={() => act("dismiss", async () => { await api.dismissRecipe(r.id); go("/recipes"); })}>
          Remove
        </button>
      </div>

      {r.edits.length > 0 && (
        <section className="panel stack-sm">
          <h3>What Pantri changed</h3>
          <ul className="edits">{r.edits.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </section>
      )}

      <section className="panel stack-sm" aria-labelledby="ings">
        <h2 id="ings">Ingredients</h2>
        <ul className="list">
          {r.ingredients.map((g, i) => {
            const cls = g.status === "basic" ? "basic" : g.have_now ? "have" : "missing";
            return (
              <li key={i} className={`ing ${cls}`}>
                <span className="mark" aria-hidden="true">{cls === "missing" ? "x" : cls === "basic" ? "·" : "✓"}</span>
                <span className="grow">{g.text}</span>
                <span className="sr-only">{cls === "missing" ? "missing" : cls === "basic" ? "pantry basic" : "you have this"}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel stack-sm" aria-labelledby="shop">
        <div className="spread">
          <h2 id="shop">To buy</h2>
          {shopping.length > 0 && (
            <button className="btn btn-small" onClick={copyList}><Icon name="copy" /> {copied ? "Copied" : "Copy list"}</button>
          )}
        </div>
        {shopping.length ? <ul className="edits" style={{ color: "var(--ink)" }}>{shopping.map((m, i) => <li key={i}>{m}</li>)}</ul>
          : <p className="muted">Nothing. You have everything for this one.</p>}
      </section>

      <section className="stack-sm" aria-labelledby="method">
        <h2 id="method">Method</h2>
        <ol className="steps">{r.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      </section>
    </article>
  );
}
