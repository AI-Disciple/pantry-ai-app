import type { Draft, Item, Level, Storage } from "../lib/types";
import { addDays, LEVEL_LABEL, STORAGE_LABEL, todayISO } from "../lib/util";

export type Editable = Pick<Item, "name" | "category" | "qty_kind" | "qty_count" | "qty_unit" | "qty_level" | "storage" |
  "storage_tip" | "purchased_on" | "expires_on" | "expiry_source"> & Partial<Pick<Draft, "followup" | "followup_answer" | "product_key">>;

export const CATEGORIES = [
  "Fruit", "Vegetables", "Dairy & eggs", "Meat", "Poultry", "Seafood", "Plant protein", "Prepared & deli",
  "Bakery", "Grains & pasta", "Canned & jarred", "Baking", "Spices & condiments", "Oils & vinegars",
  "Frozen", "Snacks & sweets", "Drinks", "Other",
];

/** Edit one item: name, quantity (count or fill level), expiry, storage. Used in review and inventory. */
export function ItemEditor<T extends Editable>({ item, onChange, idPrefix }: {
  item: T; onChange: (next: T) => void; idPrefix: string;
}) {
  const set = (patch: Partial<Editable>) => onChange({ ...item, ...patch });
  const id = (s: string) => `${idPrefix}-${s}`;

  return (
    <div className="editor">
      {item.followup && (
        <div className="followup">
          <span className="small"><strong>{item.followup.question}</strong></span>
          <div className="row-wrap">
            {item.followup.options.map((o) => (
              <button
                key={o.label} type="button" className="chip" aria-pressed={item.followup_answer === o.label}
                onClick={() => set({ followup_answer: o.label, expires_on: addDays(todayISO(), o.days), expiry_source: "manual" })}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="field" htmlFor={id("name")}>
        Name
        <input id={id("name")} className="input" value={item.name} onChange={(e) => set({ name: e.target.value })} />
      </label>

      <div className="stack-sm">
        <span className="small"><strong>Amount</strong></span>
        <div className="row-wrap">
          <div className="segmented" role="group" aria-label="Amount type">
            <button type="button" aria-pressed={item.qty_kind === "count"}
              onClick={() => set({ qty_kind: "count", qty_count: item.qty_count ?? 1, qty_level: null })}>Count</button>
            <button type="button" aria-pressed={item.qty_kind === "level"}
              onClick={() => set({ qty_kind: "level", qty_level: item.qty_level ?? "full", qty_count: null })}>Fill level</button>
          </div>
          {item.qty_kind === "count" ? (
            <div className="stepper">
              <button type="button" aria-label="One less" onClick={() => set({ qty_count: Math.max(0, (item.qty_count ?? 1) - 1) })}>−</button>
              <input aria-label="Count" inputMode="decimal" value={item.qty_count ?? 1}
                onChange={(e) => set({ qty_count: Number(e.target.value.replace(",", ".")) || 0 })} />
              <button type="button" aria-label="One more" onClick={() => set({ qty_count: (item.qty_count ?? 0) + 1 })}>+</button>
            </div>
          ) : (
            <div className="segmented" role="group" aria-label="Fill level">
              {(Object.keys(LEVEL_LABEL) as Level[]).map((l) => (
                <button key={l} type="button" aria-pressed={item.qty_level === l} onClick={() => set({ qty_level: l })}>
                  {LEVEL_LABEL[l]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="editor-grid">
        <label className="field" htmlFor={id("exp")}>
          <span>Use by <span className="hint">(empty if it keeps)</span></span>
          <input id={id("exp")} type="date" className="input" value={item.expires_on ?? ""}
            onChange={(e) => set({ expires_on: e.target.value || null, expiry_source: e.target.value ? "manual" : "none" })} />
        </label>
        <label className="field" htmlFor={id("storage")}>
          Stored in
          <select id={id("storage")} className="input" value={item.storage ?? ""}
            onChange={(e) => set({ storage: (e.target.value || null) as Storage | null })}>
            <option value="">Not set</option>
            {Object.entries(STORAGE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="field" htmlFor={id("cat")}>
          Category
          <select id={id("cat")} className="input" value={item.category} onChange={(e) => set({ category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="field" htmlFor={id("tip")}>
          Storage tip
          <input id={id("tip")} className="input" value={item.storage_tip ?? ""} onChange={(e) => set({ storage_tip: e.target.value })} />
        </label>
      </div>
    </div>
  );
}
