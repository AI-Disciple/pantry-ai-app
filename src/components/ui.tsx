import { useState, type ReactNode } from "react";
import { daysLeft, expiryWords } from "../lib/util";

/** The app icon: a 16 x 16 pixel-art refrigerator. */
export function PixelFridge({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <rect x="4" y="2" width="8" height="3" fill="#9ED8BF" />
      <rect x="4" y="6" width="8" height="8" fill="#9ED8BF" />
      <rect x="4" y="1" width="8" height="1" fill="#1E2B2A" />
      <rect x="4" y="14" width="8" height="1" fill="#1E2B2A" />
      <rect x="3" y="2" width="1" height="12" fill="#1E2B2A" />
      <rect x="12" y="2" width="1" height="12" fill="#1E2B2A" />
      <rect x="4" y="5" width="8" height="1" fill="#1E2B2A" />
      <rect x="5" y="2" width="1" height="2" fill="#FFFFFF" />
      <rect x="5" y="7" width="1" height="5" fill="#FFFFFF" />
      <rect x="10" y="3" width="1" height="2" fill="#1E2B2A" />
      <rect x="10" y="7" width="1" height="4" fill="#1E2B2A" />
      <rect x="4" y="15" width="2" height="1" fill="#1E2B2A" />
      <rect x="10" y="15" width="2" height="1" fill="#1E2B2A" />
    </svg>
  );
}

const paths: Record<string, ReactNode> = {
  home: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  kitchen: <><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M6 9h12M9 5.5v2M9 12v4" /></>,
  recipes: <><path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z" /><path d="M5 17a3 3 0 013-3h11M9 8h6" /></>,
  me: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  receipt: <><path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  pencil: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
  trash: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  refresh: <path d="M19 8a8 8 0 10.5 6M19 3v5h-5" />,
  copy: <><rect x="8" y="8" width="11" height="12" rx="2" /><path d="M5 15V5a1 1 0 011-1h9" /></>,
  bookmark: <path d="M7 4h10v17l-5-4-5 4z" />,
  link: <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></>,
};

export function Icon({ name, title }: { name: keyof typeof paths | string; title?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title && <title>{title}</title>}
      {paths[name]}
    </svg>
  );
}

/** The pixel "days left" magnet. */
export function DaysBadge({ expires }: { expires: string | null }) {
  const d = daysLeft(expires);
  const label = expiryWords(d);
  if (d == null) {
    return <div className="days keeps" title={label} aria-label={label}><b>~</b><small>keeps</small></div>;
  }
  const cls = d < 0 ? "gone" : d === 0 ? "now" : d <= 2 ? "soon" : d <= 6 ? "ok" : "";
  return (
    <div className={`days ${cls}`} title={label} aria-label={label}>
      <b>{d < 0 ? `-${Math.min(99, -d)}` : d === 0 ? "!" : Math.min(99, d)}</b>
      <small>{d < 0 ? "past" : d === 0 ? "today" : d === 1 ? "day" : "days"}</small>
    </div>
  );
}

export function Status({ kind = "info", children }: { kind?: "info" | "ok" | "error"; children: ReactNode }) {
  return <div className={`status status-${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}

export function Working({ children }: { children: ReactNode }) {
  return (
    <div className="status status-info working" role="status">
      <span className="pixel-spinner" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

/** Small list editor: type and press Enter (or comma) to add, tap × to remove. */
export function TagInput({ value, onChange, placeholder, label }: {
  value: string[]; onChange: (v: string[]) => void; placeholder?: string; label: string;
}) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const parts = raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (!parts.length) return;
    onChange([...new Set([...value, ...parts])]);
    setDraft("");
  };
  return (
    <div className="stack-sm">
      <div className="row-wrap">
        {value.map((t) => (
          <span key={t} className="chip">
            {t}
            <button type="button" className="x" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}>×</button>
          </span>
        ))}
      </div>
      <div className="row">
        <input
          className="input grow" value={draft} placeholder={placeholder} aria-label={label}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(draft); }
          }}
        />
        <button type="button" className="btn" onClick={() => add(draft)} disabled={!draft.trim()}>Add</button>
      </div>
    </div>
  );
}
