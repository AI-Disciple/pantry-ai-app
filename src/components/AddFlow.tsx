import { useRef, useState } from "react";
import { api } from "../lib/api";
import type { Draft, Item } from "../lib/types";
import { qtyText, resizeImage, STORAGE_LABEL, todayISO, uid } from "../lib/util";
import { ItemEditor } from "./ItemEditor";
import { DaysBadge, Icon, Status, Working } from "./ui";

export type Mode = "receipt" | "shelf" | "manual";

const MODES: { mode: Mode; label: string; hint: string; icon: string }[] = [
  { mode: "receipt", label: "Receipt", hint: "One or more photos", icon: "receipt" },
  { mode: "shelf", label: "Shelf photo", hint: "What's already at home", icon: "camera" },
  { mode: "manual", label: "Type it", hint: "One item per line", icon: "pencil" },
];

const blankDraft = (): Draft => ({
  key: uid(), name: "", product_key: "", category: "Other", qty_kind: "count", qty_count: 1, qty_unit: null,
  qty_level: null, storage: "fridge", storage_tip: null, purchased_on: todayISO(), expires_on: null,
  expiry_source: "none", lookup_id: null, lookup_name: null, followup: null, source: "manual",
});

/**
 * The add-items flow: pick photos or type a list, let the AI read it, then review every item
 * (names, amounts, expiry guesses) before anything is saved.
 */
export default function AddFlow({ initialMode = "receipt", setup = false, modes, onSaved }: {
  initialMode?: Mode; setup?: boolean; modes?: Mode[]; onSaved: (items: Item[]) => void;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [photos, setPhotos] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [staples, setStaples] = useState<string[]>([]);
  const [pickedStaples, setPickedStaples] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const shown = MODES.filter((m) => !modes || modes.includes(m.mode));

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    try {
      const room = 4 - photos.length;
      const next = await Promise.all([...files].slice(0, room).map((f) => resizeImage(f)));
      setPhotos([...photos, ...next]);
      if (files.length > room) setError("Up to 4 photos at a time. Save these first, then add the rest.");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const withKeys = (items: Omit<Draft, "key">[]): Draft[] => items.map((d) => ({ ...d, key: uid() }));

  async function read() {
    setError(null);
    setBusy(mode === "receipt" ? "Reading your receipt…" : mode === "shelf" ? "Looking at your shelves…" : "Reading your list…");
    try {
      const res = mode === "manual" ? await api.readText(text, setup) : await api.readPhotos(mode, photos, setup);
      setDrafts(withKeys(res.items));
      setStaples(res.missing_staples);
      if (!res.items.length) setError("No food items found. Try a sharper photo, or type them instead.");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  }

  async function addStaples() {
    if (!pickedStaples.length) return;
    setBusy("Adding those…");
    setError(null);
    try {
      const res = await api.readText(pickedStaples.join("\n"), setup);
      setDrafts([...(drafts ?? []), ...withKeys(res.items)]);
      setStaples(staples.filter((s) => !pickedStaples.includes(s)));
      setPickedStaples([]);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  }

  async function save() {
    if (!drafts) return;
    const ready = drafts.filter((d) => d.name.trim());
    if (!ready.length) return setError("Nothing to save yet.");
    setBusy(`Saving ${ready.length} item${ready.length === 1 ? "" : "s"}…`);
    setError(null);
    try {
      const { items } = await api.addItems(ready.map(({ key: _k, lookup_name: _l, followup: _f, followup_answer: _a, ...d }) => d));
      onSaved(items);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  // ---------------------------------------------------------------- review step
  if (drafts) {
    const unanswered = drafts.filter((d) => d.followup && !d.followup_answer).length;
    return (
      <div className="stack">
        <div className="spread">
          <div>
            <h2>Check before saving</h2>
            <p className="muted small">
              {drafts.length} item{drafts.length === 1 ? "" : "s"}. Fix anything that's off; nothing is saved until you tap Save.
              {unanswered > 0 && ` ${unanswered} item${unanswered === 1 ? " has" : "s have"} a quick question about freshness.`}
            </p>
          </div>
        </div>

        <ul className="list panel panel-tight">
          {drafts.map((d, i) => (
            <li key={d.key}>
              <div className="item-row">
                <DaysBadge expires={d.expires_on} />
                <button type="button" className="grow group-head" style={{ padding: 0 }}
                  aria-expanded={open === d.key} onClick={() => setOpen(open === d.key ? null : d.key)}>
                  <div className="name">{d.name || "Unnamed item"}</div>
                  <div className="meta">
                    {qtyText(d)}{d.storage ? ` · ${STORAGE_LABEL[d.storage]}` : ""}
                    {d.followup && !d.followup_answer && <> · <span className="tag tag-amber">{d.followup.question}</span></>}
                  </div>
                </button>
                <button type="button" className="icon-btn" aria-label={`Remove ${d.name}`}
                  onClick={() => setDrafts(drafts.filter((x) => x.key !== d.key))}>
                  <Icon name="trash" />
                </button>
              </div>
              {open === d.key && (
                <ItemEditor idPrefix={d.key} item={d}
                  onChange={(next) => setDrafts(drafts.map((x, j) => (j === i ? next : x)))} />
              )}
            </li>
          ))}
        </ul>

        <button type="button" className="btn" onClick={() => {
          const b = blankDraft();
          setDrafts([...drafts, b]);
          setOpen(b.key);
        }}>
          <Icon name="plus" /> Add an item by hand
        </button>

        {staples.length > 0 && (
          <div className="panel stack-sm">
            <h3>Not spotted</h3>
            <p className="muted small">I didn't see these. Tap the ones you do have.</p>
            <div className="row-wrap">
              {staples.map((s) => (
                <button key={s} type="button" className="chip" aria-pressed={pickedStaples.includes(s)}
                  onClick={() => setPickedStaples(pickedStaples.includes(s) ? pickedStaples.filter((x) => x !== s) : [...pickedStaples, s])}>
                  {s}
                </button>
              ))}
            </div>
            {pickedStaples.length > 0 && (
              <button type="button" className="btn btn-small" onClick={addStaples} disabled={!!busy}>
                Add {pickedStaples.length} to the list
              </button>
            )}
          </div>
        )}

        {error && <Status kind="error">{error}</Status>}
        {busy && <Working>{busy}</Working>}
        <div className="row">
          <button type="button" className="btn" onClick={() => { setDrafts(null); setStaples([]); }} disabled={!!busy}>Start over</button>
          <button type="button" className="btn btn-primary grow" onClick={save} disabled={!!busy || !drafts.length}>
            Save {drafts.length} item{drafts.length === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- input step
  return (
    <div className="stack">
      {shown.length > 1 && (
        <div className="choice-grid" role="group" aria-label="How to add">
          {shown.map((m) => (
            <button key={m.mode} type="button" className="choice" aria-pressed={mode === m.mode}
              onClick={() => { setMode(m.mode); setError(null); }}>
              <Icon name={m.icon} />
              <strong>{m.label}</strong>
              <span>{m.hint}</span>
            </button>
          ))}
        </div>
      )}

      {mode === "manual" ? (
        <label className="field">
          What do you have?
          <span className="hint">One item per line. Amounts help: "6 eggs", "half a bag of rice", "2 chicken breasts".</span>
          <textarea className="input" value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"6 eggs\nmilk\n3 bananas\nspinach\nhalf a bag of rice"} />
        </label>
      ) : (
        <div className="stack-sm">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/*" multiple className="sr-only"
            onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          {photos.length < 4 && (
            <button type="button" className="drop" onClick={() => fileRef.current?.click()}>
              <Icon name="camera" />
              <strong>{photos.length ? "Add another photo" : mode === "receipt" ? "Take or choose receipt photos" : "Take or choose a shelf photo"}</strong>
              <span className="small">
                {mode === "receipt" ? "A long receipt can go in several photos. Several stores are fine too." : "Fridge, cupboard or counter. Open doors, good light."}
              </span>
            </button>
          )}
          {photos.length > 0 && (
            <div className="photo-strip">
              {photos.map((p, i) => (
                <figure key={i}>
                  <img src={p} alt={`Photo ${i + 1}`} />
                  <button type="button" className="icon-btn" style={{ background: "#fff" }} aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>
                    <Icon name="close" />
                  </button>
                </figure>
              ))}
            </div>
          )}
        </div>
      )}

      {error && <Status kind="error">{error}</Status>}
      {busy ? <Working>{busy} This takes a few seconds.</Working> : (
        <button type="button" className="btn btn-primary btn-block" onClick={read}
          disabled={mode === "manual" ? !text.trim() : !photos.length}>
          {mode === "receipt" ? "Read receipt" : mode === "shelf" ? "Read photo" : "Read list"}
        </button>
      )}
    </div>
  );
}
