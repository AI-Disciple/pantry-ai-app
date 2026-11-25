// Database access for Pantri.
// The function connects with the project's built-in SUPABASE_DB_URL and immediately drops to the
// restricted role `pantri_app` inside every transaction, with the acting user set in `pantri.user_id`.
// Row-level security in schema `pantri` then limits every query to that user's rows, and the role has
// no grants anywhere outside `pantri` (see supabase/migrations/20261125000001_pantri_schema.sql).
import postgres from "npm:postgres@3.4.5";

export const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false,
  max: 4,
  idle_timeout: 20,
  connect_timeout: 10,
  // keep DATE columns as 'YYYY-MM-DD' strings
  types: {
    date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x },
  },
});

export type Tx = postgres.TransactionSql;

/** Run `fn` in one short transaction as pantri_app acting for `uid`. Never call outside services inside. */
export function asUser<T>(uid: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql.begin(async (tx) => {
    await tx`select set_config('role', 'pantri_app', true), set_config('pantri.user_id', ${uid}, true)`;
    return await fn(tx);
  }) as Promise<T>;
}

// Pass as ${jsonb(v)}::text::jsonb (or $n::text::jsonb). A bare ::jsonb makes postgres.js JSON-encode the
// string a second time, storing a JSON string instead of the array/object.
export const jsonb = (v: unknown) => JSON.stringify(v ?? null);

/** Errors whose message is safe to show to the user. */
export class PublicError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/** Reserve units against pantri.limits. Throws a friendly 429 when a daily limit is reached. */
export async function consume(uid: string, kind: string, n = 1) {
  const ok = await asUser(uid, async (tx) => (await tx`select pantri.consume(${kind}, ${n}) as ok`)[0].ok);
  if (!ok) throw new PublicError("You've hit today's limit for this. It resets at midnight UTC.", 429);
}

export async function logCall(uid: string, c: {
  service: "anthropic" | "brightdata";
  operation: string;
  units?: number;
  ok: boolean;
  httpStatus?: number;
  error?: string;
}) {
  try {
    await asUser(uid, (tx) => tx`
      insert into pantri.external_calls (service, operation, user_id, units, ok, http_status, error)
      values (${c.service}, ${c.operation}, ${uid}, ${c.units ?? null}, ${c.ok}, ${c.httpStatus ?? null},
              ${c.error ? c.error.slice(0, 500) : null})`);
  } catch (e) {
    console.error("logCall failed", e);
  }
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(toIso + "T00:00:00Z") - Date.parse(fromIso + "T00:00:00Z")) / 86400000);
}

export const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

export const productKey = (name: string) =>
  name.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, 120) || "item";
