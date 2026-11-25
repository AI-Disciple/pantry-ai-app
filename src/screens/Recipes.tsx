import { useEffect, useState } from "react";
import { Icon, PixelFridge, Status, Working } from "../components/ui";
import { api } from "../lib/api";
import type { Me, Recipe } from "../lib/types";

export function RecipeCard({ r }: { r: Recipe }) {
  const missing = r.missing_now ?? r.missing;
  return (
    <a className="recipe-card" href={`#/recipes/${r.id}`}>
      {r.image_url ? <img className="thumb" src={r.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
        : <div className="thumb thumb-empty"><PixelFridge size={40} /></div>}
      <div className="stack-sm">
        <div>
          <h3>{r.title}</h3>
          <p className="faint">{[r.source_site, r.total_time].filter(Boolean).join(", ")}</p>
        </div>
        <div className="row-wrap">
          {missing.length === 0 ? <span className="tag tag-mint">Nothing to buy</span>
            : <span className="tag">{missing.length} to buy</span>}
          {r.uses_expiring.length > 0 && <span className="tag tag-amber">Uses {r.uses_expiring.slice(0, 2).join(", ")}</span>}
          {r.cooked_count > 0 && <span className="tag">Cooked {r.cooked_count}×</span>}
        </div>
      </div>
    </a>
  );
}

/** The living feed: refresh adds a small batch (up to 2 cook-now + 1 idea) and prunes stale recipes. */
export default function Recipes({ me }: { me: Me }) {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => { api.recipes().then((r) => setRecipes(r.recipes)).catch((e) => setError(e.message)); }, []);

  async function refresh() {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const res = await api.refreshRecipes();
      const { recipes: all } = await api.recipes();
      setRecipes(all);
      const parts = [];
      if (res.added.length) parts.push(`Added ${res.added.length} recipe${res.added.length === 1 ? "" : "s"}.`);
      if (res.pruned) parts.push(`Cleared ${res.pruned} that no longer fit.`);
      if (res.note) parts.push(res.note);
      setNote(parts.join(" ") || "Feed is up to date.");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const feed = (recipes ?? []).filter((r) => !r.saved);
  const cookNow = feed.filter((r) => r.section === "cook_now");
  const ideas = feed.filter((r) => r.section === "ideas");
  const saved = (recipes ?? []).filter((r) => r.saved);

  return (
    <div className="stack">
      <div className="spread">
        <div>
          <h1>Recipes</h1>
          <p className="muted small">Real recipes from the web, picked for what you have.</p>
        </div>
        <button className="btn btn-primary" onClick={refresh} disabled={busy || !me.config.recipes}>
          <Icon name="refresh" /> {busy ? "Finding…" : "Find more"}
        </button>
      </div>
      {!me.config.recipes && <Status kind="info">Recipe search isn't switched on yet: the server needs a Bright Data token.</Status>}
      {busy && <Working>Searching recipe sites and checking them against your kitchen. This takes about a minute.</Working>}
      {note && !busy && <Status kind="ok">{note}</Status>}
      {error && <Status kind="error">{error}</Status>}
      {!recipes && !error && <Working>Loading recipes…</Working>}

      {recipes && (
        <>
          <section className="stack-sm" aria-labelledby="cook-now">
            <h2 id="cook-now">Cook now</h2>
            {cookNow.length ? cookNow.map((r) => <RecipeCard key={r.id} r={r} />)
              : <p className="muted small">Nothing here yet. Tap Find more to look for dishes you can make right away.</p>}
          </section>
          <section className="stack-sm" aria-labelledby="ideas">
            <h2 id="ideas">Ideas</h2>
            {ideas.length ? ideas.map((r) => <RecipeCard key={r.id} r={r} />)
              : <p className="muted small">New things to try, built around food that's close to expiring, show up here.</p>}
          </section>
          {saved.length > 0 && (
            <section className="stack-sm" aria-labelledby="saved">
              <h2 id="saved">Saved</h2>
              {saved.map((r) => <RecipeCard key={r.id} r={r} />)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
