// Bright Data access for recipe search and page fetches.
// Secret BRIGHTDATA_API_TOKEN is required. Optional: BRIGHTDATA_SERP_ZONE and BRIGHTDATA_UNLOCKER_ZONE;
// when unset, the account's active zones are looked up once per cold start.
import { consume, logCall } from "./db.ts";

const API = "https://api.brightdata.com";
const token = () => Deno.env.get("BRIGHTDATA_API_TOKEN") ?? "";
export const brightdataConfigured = () => !!token();

const headers = () => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

async function fetchWithTimeout(url: string, init: RequestInit & { timeoutMs?: number } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 45_000);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

let zones: { serp: string | null; unlocker: string | null } | null = null;
async function getZones(uid: string) {
  if (zones) return zones;
  const envSerp = Deno.env.get("BRIGHTDATA_SERP_ZONE") || null;
  const envUnlocker = Deno.env.get("BRIGHTDATA_UNLOCKER_ZONE") || null;
  let serp = envSerp, unlocker = envUnlocker;
  if (!serp || !unlocker) {
    try {
      const res = await fetchWithTimeout(`${API}/zone/get_active_zones`, { headers: headers(), timeoutMs: 15_000 });
      const list = res.ok ? await res.json() : [];
      if (Array.isArray(list)) {
        serp ??= list.find((z: any) => /serp/i.test(`${z.type} ${z.name}`))?.name ?? null;
        unlocker ??= list.find((z: any) => /unblock|unlock/i.test(`${z.type} ${z.name}`))?.name ?? null;
      }
      await logCall(uid, {
        service: "brightdata", operation: "zones", ok: res.ok, httpStatus: res.status,
        error: res.ok ? undefined : (await res.text().catch(() => "")).slice(0, 300),
      });
    } catch (e) {
      await logCall(uid, { service: "brightdata", operation: "zones", ok: false, error: String(e) });
    }
  }
  zones = { serp, unlocker };
  return zones;
}

async function request(uid: string, op: string, zone: string, url: string, extra: Record<string, unknown> = {}) {
  await consume(uid, "brightdata_calls");
  try {
    const res = await fetchWithTimeout(`${API}/request`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ zone, url, format: "raw", ...extra }),
      timeoutMs: 50_000,
    });
    const text = await res.text();
    await logCall(uid, {
      service: "brightdata", operation: op, units: 1, ok: res.ok, httpStatus: res.status,
      error: res.ok ? undefined : `zone ${zone}: ${text.slice(0, 300)}`,
    });
    return res.ok ? text : null;
  } catch (e) {
    await logCall(uid, { service: "brightdata", operation: op, units: 1, ok: false, error: String(e) });
    return null;
  }
}

export type SearchHit = { url: string; title: string; snippet: string };

/** One web search. Uses the SERP zone (parsed JSON) and falls back to the Web Unlocker. */
export async function searchWeb(uid: string, query: string): Promise<SearchHit[]> {
  const z = await getZones(uid);
  const google = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=en&num=10`;
  if (z.serp) {
    const text = await request(uid, "search", z.serp, `${google}&brd_json=1`);
    if (text) {
      try {
        const data = JSON.parse(text);
        const hits = (data.organic ?? []).map((o: any) => ({
          url: String(o.link ?? o.url ?? ""), title: String(o.title ?? ""), snippet: String(o.description ?? o.snippet ?? ""),
        })).filter((h: SearchHit) => /^https?:\/\//.test(h.url));
        if (hits.length) return hits;
      } catch { /* not JSON, fall through */ }
    }
  }
  if (z.unlocker) {
    const md = await request(uid, "search_unlocker", z.unlocker, google, { data_format: "markdown" });
    if (md) return linksFromMarkdown(md);
  }
  return [];
}

function linksFromMarkdown(md: string): SearchHit[] {
  const out: SearchHit[] = [];
  const seen = new Set<string>();
  for (const m of md.matchAll(/\[([^\]]{3,200})\]\((https?:\/\/[^)\s]+)\)/g)) {
    let url = m[2];
    let host = "";
    try { host = new URL(url).hostname; } catch { continue; }
    if (/google\./.test(host)) {
      const g = /[?&](?:q|url)=(https?[^&]+)/.exec(url);
      if (!g) continue;
      url = decodeURIComponent(g[1]);
    }
    const key = url.split("#")[0];
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ url: key, title: m[1].replace(/[#*_]/g, "").trim(), snippet: "" });
  }
  return out.slice(0, 15);
}

/** Fetch a page's raw HTML through the Web Unlocker (plain fetch as a fallback). */
export async function fetchPage(uid: string, url: string): Promise<string | null> {
  const z = await getZones(uid);
  if (z.unlocker) {
    const html = await request(uid, "page", z.unlocker, url);
    if (html) return html;
  }
  try {
    const res = await fetchWithTimeout(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; PantriRecipeReader/1.0)", Accept: "text/html" },
      timeoutMs: 15_000,
    });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ schema.org Recipe parsing
export type ParsedRecipe = {
  url: string; site: string; title: string; image: string | null; servings: string | null;
  total_time: string | null; cuisine: string | null; ingredients: string[]; steps: string[];
};

const decode = (s: string) =>
  s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();

function isoDuration(s: unknown): string | null {
  if (typeof s !== "string") return null;
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i.exec(s.trim());
  if (!m) return null;
  const mins = (Number(m[1] ?? 0) * 24 + Number(m[2] ?? 0)) * 60 + Number(m[3] ?? 0);
  if (!mins) return null;
  return mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ""}` : `${mins} min`;
}

function findRecipe(node: any): any {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const n of node) { const r = findRecipe(n); if (r) return r; }
    return null;
  }
  const t = node["@type"];
  if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) return node;
  if (node["@graph"]) return findRecipe(node["@graph"]);
  if (node.mainEntity) return findRecipe(node.mainEntity);
  return null;
}

function steps(instr: any): string[] {
  if (!instr) return [];
  if (typeof instr === "string") return instr.split(/\n+|(?<=\.)\s+(?=[A-Z])/).map(decode).filter(Boolean);
  if (Array.isArray(instr)) return instr.flatMap(steps);
  if (typeof instr === "object") {
    if (instr.itemListElement) return steps(instr.itemListElement);
    if (instr.text) return [decode(String(instr.text))];
    if (instr.name) return [decode(String(instr.name))];
  }
  return [];
}

export function parseRecipe(url: string, html: string): ParsedRecipe | null {
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: any;
    try { data = JSON.parse(m[1].trim()); } catch { continue; }
    const r = findRecipe(data);
    if (!r) continue;
    const ingredients = (Array.isArray(r.recipeIngredient) ? r.recipeIngredient : r.ingredients ?? [])
      .map((x: unknown) => decode(String(x))).filter(Boolean).slice(0, 40);
    if (ingredients.length < 2) continue;
    const img = Array.isArray(r.image) ? r.image[0] : r.image;
    const yieldRaw = Array.isArray(r.recipeYield) ? r.recipeYield[0] : r.recipeYield;
    return {
      url,
      site: new URL(url).hostname.replace(/^www\./, ""),
      title: decode(String(r.name ?? "Recipe")).slice(0, 200),
      image: typeof img === "string" ? img : typeof img?.url === "string" ? img.url : null,
      servings: yieldRaw != null ? decode(String(yieldRaw)).slice(0, 40) : null,
      total_time: isoDuration(r.totalTime) ?? isoDuration(r.cookTime) ?? null,
      cuisine: Array.isArray(r.recipeCuisine) ? String(r.recipeCuisine[0] ?? "") || null : (r.recipeCuisine ? String(r.recipeCuisine) : null),
      ingredients,
      steps: steps(r.recipeInstructions).map((s) => s.slice(0, 600)).filter((s) => s.length > 2).slice(0, 30),
    };
  }
  return null;
}
