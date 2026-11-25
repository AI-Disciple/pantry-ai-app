import { useEffect, useMemo, useState } from "react";
import { ItemEditor } from "../components/ItemEditor";
import { DaysBadge, Icon, Status, Working } from "../components/ui";
import { api } from "../lib/api";
import type { Item } from "../lib/types";
import { daysLeft, expiryWords, groupBy, qtyText, STORAGE_LABEL } from "../lib/util";

/** Everything currently owned. Each purchase is its own item; grouping by product is display only. */
export default function Kitchen() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<Item | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.items().then((r) => setItems(r.items)).catch((e) => setError(e.message)); }, []);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (items ?? []).filter((i) => !q || i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q));
    const g = [...groupBy(list, (i) => i.product_key).entries()].map(([key, rows]) => {
      const soonest = rows.map((r) => r.expires_on).filter(Boolean).sort()[0] ?? null;
      return { key, rows, soonest, name: rows[0].name, category: rows[0].category };
    });
    return g.sort((a, b) => (a.soonest ?? "9999") .localeCompare(b.soonest ?? "9999") || a.name.localeCompare(b.name));
  }, [items, query]);

  async function saveEdit() {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const { item } = await api.updateItem(editing.id, editing);
      setItems((items ?? []).map((i) => (i.id === item.id ? item : i)));
      setEditing(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setSaving(false);
  }

  async function remove(item: Item) {
    setItems((items ?? []).filter((i) => i.id !== item.id));
    if (editing?.id === item.id) setEditing(null);
    try {
      await api.deleteItems([item.id]);
    } catch (e) {
      setError((e as Error).message);
      api.items().then((r) => setItems(r.items));
    }
  }

  if (!items) return error ? <Status kind="error">{error}</Status> : <Working>Opening the fridge…</Working>;

  return (
    <div className="stack">
      <div className="spread">
        <div>
          <h1>Kitchen</h1>
          <p className="muted small">{items.length} item{items.length === 1 ? "" : "s"}, soonest to expire first.</p>
        </div>
      </div>
      <label className="row panel" style={{ padding: "4px 12px" }}>
        <Icon name="search" />
        <input className="input grow" style={{ border: 0, boxShadow: "none" }} placeholder="Find an item"
          aria-label="Find an item" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {error && <Status kind="error">{error}</Status>}

      {items.length === 0 ? (
        <div className="panel empty">
          <p className="muted">Nothing here yet. Add a receipt, a shelf photo or a quick list.</p>
          <a className="btn btn-primary" href="#/add">Add items</a>
        </div>
      ) : (
        <ul className="list panel panel-tight">
          {groups.map((g) => {
            const single = g.rows.length === 1;
            const expanded = open === g.key || single;
            return (
              <li key={g.key}>
                <button type="button" className="group-head item-row" aria-expanded={expanded}
                  onClick={() => setOpen(open === g.key ? null : g.key)}>
                  <DaysBadge expires={g.soonest} />
                  <div className="grow">
                    <div className="name">{single ? g.rows[0].name : `${g.name} · ${g.rows.length}`}</div>
                    <div className="meta">
                      {single ? `${qtyText(g.rows[0])} · ${g.rows[0].storage_tip || (g.rows[0].storage ? STORAGE_LABEL[g.rows[0].storage] : g.category)}`
                        : `${g.rows.map(qtyText).join(", ")}`}
                    </div>
                  </div>
                  {!single && <span className="faint" aria-hidden="true">{expanded ? "Hide" : "Show"}</span>}
                </button>
                {expanded && (
                  <div className={single ? "" : "group-body"}>
                    {g.rows.map((i) => (
                      <div key={i.id}>
                        <div className="item-row">
                          {!single && <DaysBadge expires={i.expires_on} />}
                          <div className="grow">
                            {!single && <div className="name">{i.name}</div>}
                            <div className="meta">
                              {!single && `${qtyText(i)} · `}{expiryWords(daysLeft(i.expires_on))}
                              {i.storage_tip && !single ? ` · ${i.storage_tip}` : ""}
                              {` · bought ${new Date(i.purchased_on + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}
                            </div>
                          </div>
                          <button className="icon-btn" aria-label={`Edit ${i.name}`}
                            onClick={() => setEditing(editing?.id === i.id ? null : { ...i })}><Icon name="pencil" /></button>
                          <button className="icon-btn" aria-label={`Delete ${i.name}`} onClick={() => remove(i)}><Icon name="trash" /></button>
                        </div>
                        {editing?.id === i.id && (
                          <div>
                            <ItemEditor idPrefix={i.id} item={editing} onChange={setEditing} />
                            <div className="row" style={{ padding: "0 18px 16px" }}>
                              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
                              <button className="btn btn-primary grow" disabled={saving || !editing.name.trim()} onClick={saveEdit}>
                                {saving ? "Saving…" : "Save changes"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
