// pantri-api: the only backend of Pantri. The browser never touches the database directly.
// POST { action, ...params } with the user's Supabase access token in Authorization.
// Every query runs as the restricted role pantri_app for that user (see db.ts).
//
// Secrets used: SUPABASE_DB_URL, SUPABASE_URL, SUPABASE_ANON_KEY (built in), ANTHROPIC_API_KEY,
// BRIGHTDATA_API_TOKEN, optional PANTRI_ALLOWED_ORIGINS (comma separated), PANTRI_VISION_MODEL,
// PANTRI_REASONING_MODEL, PANTRI_JUDGING_MODEL, BRIGHTDATA_SERP_ZONE, BRIGHTDATA_UNLOCKER_ZONE.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { aiConfigured, MODELS } from "./ai.ts";
import { brightdataConfigured } from "./brightdata.ts";
import { asUser, clean, jsonb, PublicError } from "./db.ts";
import { addItems, confirmItems, dashboard, deleteItems, listItems, readItems, updateItem } from "./items.ts";
import { listRecipes, recipeAction, refresh } from "./recipes.ts";

const allowed = (Deno.env.get("PANTRI_ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const corsFor = (origin: string | null) => ({
  "Access-Control-Allow-Origin": !allowed.length ? "*" : origin && allowed.includes(origin) ? origin : allowed[0],
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const DEFAULT_ALWAYS_HAVE = ["salt", "black pepper", "cooking oil", "olive oil", "sugar", "flour", "water"];

async function me(uid: string, displayName: string | null) {
  return await asUser(uid, async (tx) => {
    await tx`insert into pantri.profiles (user_id, display_name, always_have)
             values (${uid}, ${displayName}, ${DEFAULT_ALWAYS_HAVE}::text[]) on conflict (user_id) do nothing`;
    const [p] = await tx`select * from pantri.profiles`;
    return p;
  });
}

const strList = (v: unknown, max: number, len = 60) =>
  Array.isArray(v) ? [...new Set(v.map((x) => clean(x, len).toLowerCase()).filter(Boolean))].slice(0, max) : undefined;
const siteList = (v: unknown) =>
  strList(v, 30, 120)?.map((s) => s.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "")).filter((s) => s.includes("."));

async function updateProfile(uid: string, body: any) {
  const p = body.profile ?? {};
  return await asUser(uid, async (tx) => {
    const [cur] = await tx`select * from pantri.profiles`;
    if (!cur) throw new PublicError("Profile missing, reload the app", 409);
    const diet = p.diet && typeof p.diet === "object"
      ? {
        restrictions: strList(p.diet.restrictions, 20) ?? [],
        dislikes: strList(p.diet.dislikes, 40) ?? [],
        notes: clean(p.diet.notes, 500),
      }
      : cur.diet;
    const next = {
      display_name: p.display_name !== undefined ? clean(p.display_name, 80) || null : cur.display_name,
      diet,
      always_have: strList(p.always_have, 60) ?? cur.always_have,
      preferred_sites: siteList(p.preferred_sites) ?? cur.preferred_sites,
      blocked_sites: siteList(p.blocked_sites) ?? cur.blocked_sites,
      setup_step: Number.isInteger(p.setup_step) ? Math.max(0, Math.min(4, p.setup_step)) : cur.setup_step,
    };
    const [row] = await tx`
      update pantri.profiles set display_name = ${next.display_name}, diet = ${jsonb(next.diet)}::text::jsonb,
        always_have = ${next.always_have}::text[], preferred_sites = ${next.preferred_sites}::text[],
        blocked_sites = ${next.blocked_sites}::text[], setup_step = ${next.setup_step}
      returning *`;
    return row;
  });
}

async function resetTaste(uid: string) {
  await asUser(uid, (tx) => tx`update pantri.profiles set taste_profile = '{}'::jsonb`);
  return { ok: true };
}

Deno.serve(async (req) => {
  const cors = corsFor(req.headers.get("Origin"));
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Not signed in" }, 401);
  const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !user) return json({ error: "Not signed in" }, 401);
  const uid = user.id;

  try {
    const body = await req.json().catch(() => ({}));
    switch (body.action) {
      case "me": {
        const profile = await me(uid, clean(user.user_metadata?.display_name, 80) || null);
        return json({
          profile,
          email: user.email,
          config: { ai: aiConfigured(), recipes: brightdataConfigured(), models: MODELS },
        });
      }
      case "profile.update": return json({ profile: await updateProfile(uid, body) });
      case "profile.reset_taste": return json(await resetTaste(uid));
      case "dashboard": return json(await dashboard(uid));
      case "items.list": return json({ items: await listItems(uid) });
      case "items.read": return json(await readItems(uid, body));
      case "items.add": return json({ items: await addItems(uid, body) });
      case "items.update": return json({ item: await updateItem(uid, body) });
      case "items.delete": return json(await deleteItems(uid, body));
      case "items.confirm": return json(await confirmItems(uid, body));
      case "recipes.list": return json({ recipes: await listRecipes(uid) });
      case "recipes.refresh": return json(await refresh(uid));
      case "recipes.open":
      case "recipes.save":
      case "recipes.dismiss":
      case "recipes.cooked":
        return json(await recipeAction(uid, body));
      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    if (e instanceof PublicError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "Something went wrong" }, 500);
  }
});
