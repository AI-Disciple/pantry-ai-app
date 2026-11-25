import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { api } from "../lib/api";
import type { Dashboard, Item, Me } from "../lib/types";
import { daysLeft, expiryWords, qtyText } from "../lib/util";
import { DaysBadge, Icon, PixelFridge, Status, Working } from "../components/ui";

export default function Home({ me }: { me: Me }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => api.dashboard().then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function answer(item: Item, keep: boolean) {
    if (!data) return;
    setData({ ...data, still_have: data.still_have.filter((i) => i.id !== item.id) });
    try {
      if (keep) await api.confirmItems([item.id]);
      else await api.deleteItems([item.id]);
      if (!keep) load();
    } catch (e) {
      setError((e as Error).message);
      load();
    }
  }

  const hello = me.profile.display_name ? `Hi ${me.profile.display_name}` : "Hi there";

  if (error && !data) return <Status kind="error">{error}</Status>;
  if (!data) return <Working>Checking the fridge…</Working>;

  const soon = data.expiring.filter((i) => (daysLeft(i.expires_on) ?? 99) >= 0);
  const lapsed = data.expiring.filter((i) => (daysLeft(i.expires_on) ?? 99) < 0);

  return (
    <div className="stack">
      <div>
        <h1>{hello}</h1>
        <p className="muted">
          {data.item_count === 0 ? "Your kitchen is empty in Pantri. Start with a receipt or a shelf photo."
            : soon.length ? `${soon.length} thing${soon.length === 1 ? "" : "s"} to use in the next few days.`
            : `${data.item_count} items in your kitchen, nothing urgent.`}
        </p>
      </div>

      <div className="choice-grid">
        <a className="choice" href="#/add/receipt"><Icon name="receipt" /><strong>Scan receipt</strong><span>After shopping</span></a>
        <a className="choice" href="#/add/shelf"><Icon name="camera" /><strong>Shelf photo</strong><span>Stock what's at home</span></a>
        <a className="choice" href="#/add/manual"><Icon name="pencil" /><strong>Type items</strong><span>Quick list</span></a>
      </div>

      {error && <Status kind="error">{error}</Status>}

      {data.still_have.length > 0 && (
        <section className="notice stack-sm" aria-labelledby="still-have">
          <h2 id="still-have">Still have these?</h2>
          <p className="small muted">These may be gone. Swipe right or tap Keep if you still have it, swipe left or tap Gone to remove it.</p>
          <ul className="list">
            {data.still_have.map((i) => <StillHaveRow key={i.id} item={i} onAnswer={(keep) => answer(i, keep)} />)}
          </ul>
        </section>
      )}

      {(soon.length > 0 || lapsed.length > 0) && (
        <section aria-labelledby="use-soon">
          <div className="section-head">
            <h2 id="use-soon">Use soon</h2>
            <a href="#/kitchen">Whole kitchen</a>
          </div>
          <ul className="list panel panel-tight">
            {[...lapsed, ...soon].map((i) => (
              <li key={i.id} className="item-row">
                <DaysBadge expires={i.expires_on} />
                <div className="grow">
                  <div className="name">{i.name}</div>
                  <div className="meta">{qtyText(i)} · {expiryWords(daysLeft(i.expires_on))}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="recipe-preview">
        <div className="section-head">
          <h2 id="recipe-preview">Recipe ideas</h2>
          <a href="#/recipes">All recipes</a>
        </div>
        {data.recipes.length ? (
          <div className="stack-sm">
            {data.recipes.slice(0, 3).map((r) => (
              <a key={r.id} className="recipe-card" href={`#/recipes/${r.id}`}>
                {r.image_url ? <img className="thumb" src={r.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  : <div className="thumb thumb-empty"><PixelFridge size={40} /></div>}
                <div className="stack-sm">
                  <h3>{r.title}</h3>
                  <div className="row-wrap">
                    <span className={`tag ${r.section === "cook_now" ? "tag-mint" : ""}`}>{r.section === "cook_now" ? "Cook now" : "Idea"}</span>
                    {r.missing.length === 0 ? <span className="tag tag-mint">Nothing to buy</span>
                      : <span className="tag">{r.missing.length} to buy</span>}
                    {r.uses_expiring.length > 0 && <span className="tag tag-amber">Uses {r.uses_expiring.slice(0, 2).join(", ")}</span>}
                  </div>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="panel empty">
            <p className="muted">No recipes yet. Pantri finds real recipes on the web that use what you have.</p>
            <a className="btn" href="#/recipes">Find recipes</a>
          </div>
        )}
      </section>
    </div>
  );
}

function StillHaveRow({ item, onAnswer }: { item: Item; onAnswer: (keep: boolean) => void }) {
  const [dx, setDx] = useState(0);
  const start = useRef<number | null>(null);
  const d = daysLeft(item.expires_on);
  const why = d != null && d < 0 ? expiryWords(d)
    : item.qty_level === "almost_out" ? "Almost out for a while"
    : item.qty_kind === "count" && item.qty_count === 0 ? "None left"
    : "Bought a long time ago";

  const down = (e: RPointerEvent) => { start.current = e.clientX; };
  const move = (e: RPointerEvent) => { if (start.current != null) setDx(e.clientX - start.current); };
  const up = () => {
    if (dx > 90) onAnswer(true);
    else if (dx < -90) onAnswer(false);
    start.current = null;
    setDx(0);
  };

  return (
    <li className={`swipe ${start.current != null ? "dragging" : ""}`}
      style={{ transform: `translateX(${dx}px)`, opacity: 1 - Math.min(0.5, Math.abs(dx) / 300) }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="item-row" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <DaysBadge expires={item.expires_on} />
        <div className="grow">
          <div className="name">{item.name}</div>
          <div className="meta">{qtyText(item)} · {why}</div>
        </div>
        <button className="btn btn-small" onClick={() => onAnswer(true)}>Keep</button>
        <button className="btn btn-small btn-danger" onClick={() => onAnswer(false)}>Gone</button>
      </div>
    </li>
  );
}
