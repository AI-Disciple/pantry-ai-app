# Pantri

Turns grocery receipts and shelf photos into a kitchen inventory, tracks what expires, and finds real recipes on the web that use what you have. Spec: [Pantry App Spec Sheet.md](Pantry%20App%20Spec%20Sheet.md). Shelf lives: [Expiry Lookup.md](Expiry%20Lookup.md).

## How it fits together

| Part | Where | Notes |
|---|---|---|
| Frontend | Vite + React + TypeScript, repo root | Mobile first. Static build for Netlify (`netlify.toml`). **Not deployed yet.** |
| Backend | Supabase edge function `pantri-api` (`supabase/functions/pantri-api/`) | Deployed to the shared project. The browser calls only this function, never the database. |
| Database | Schema `pantri` in the shared Supabase project "Personal Apps & Projects" (`jwcqnmasneftqhwwahlq`) | Migrations in `supabase/migrations/`. |
| AI | Anthropic, `claude-opus-5-5` for photos and recipe reasoning | Uses the project's existing `ANTHROPIC_API_KEY` edge-function secret. |
| Recipe search | Bright Data (SERP zone for search, Web Unlocker for pages) | Needs `BRIGHTDATA_API_TOKEN` as an edge-function secret. |

Why an edge function and not Netlify functions: the Anthropic key already lives in Supabase's edge-function secrets, which Netlify functions cannot read. Netlify only hosts the static frontend.

### Isolation from the other apps in the shared project

Same procedure as Roost (`jobs` schema):

- All tables live in schema `pantri`, which is **not** exposed through the Data API.
- Role `pantri_app` (no login, no BYPASSRLS) has grants on `pantri` only. The edge function connects with the built-in `SUPABASE_DB_URL` and switches to `pantri_app` in every transaction, setting `pantri.user_id` to the signed-in user. Row-level security shows only that user's rows.
- `anon`, `authenticated`, `service_role` and `public` have no grants on the schema.
- Signups are tagged with user metadata `app: pantri`, and `public.handle_new_user` skips them (like `job-tracker`), so they get no Dream Journal profile row. The revert statement is in `supabase/migrations/20261125000002_signup_trigger_skip_pantri.sql`.
- Checked 2026-11-25: acting as `pantri_app`, all 62 tables outside `pantri` were denied (42501). Security advisors show no findings for `pantri`. The findings that remain belong to the other apps.
- The schema was first created as `pantry` and renamed to `pantri` minutes later (see `supabase/notes/`).

### Tables

`profiles` (diet, always-have list, preferred/blocked sites, taste profile, setup step) · `items` (every purchase is its own row; `product_key` groups them for display) · `recipes` (the feed, saved flag, soft dismiss) · `cook_log` · `expiry_lookup` (125 rows from `expiry_lookup.csv`) · `limits`, `usage_counters`, `external_calls` (daily caps and a log of every Anthropic and Bright Data call).

Daily limits (per user / whole app): photo reads 30 / 150, other AI calls 150 / 600, recipe refreshes 12 / 40, Bright Data requests 80 / 400. Change them in `pantri.limits`.

## Rules worth knowing

- **Expiry:** table match first. Items flagged "ask" use the low end of the range, others the middle. Items that keep longer than 4 weeks get no expiry. A date printed on a package (shelf photos) wins. Unknown items use the model's estimate. Shelf-life-sensitive items get a one-tap freshness question on the review screen.
- **Recipe refresh:** prune first (unsaved recipes untouched for 7 days, or with too many ingredients missing: 1/2 for small recipes rising to 2/3 for 12+ ingredients), then plan → search → read schema.org recipe data → score and lightly edit → add at most 2 "Cook now" + 1 "Idea". Thresholds are in `supabase/functions/pantri-api/recipes.ts` (`pruneThreshold`, `UNTOUCHED_DAYS`).
- **I cooked this** deducts ingredients (oldest first; counts go down, fill levels step down) and is the only thing the taste profile learns from.

## Run locally

```powershell
npm install
copy .env.example .env.local   # then fill in the two public values
npm run dev                     # http://localhost:5175
```

The function itself runs on Supabase. To redeploy after editing it, use the Supabase CLI (`supabase functions deploy pantri-api --project-ref jwcqnmasneftqhwwahlq`) or the Supabase MCP.

## Before going live (not done)

1. Edge-function secret `BRIGHTDATA_API_TOKEN` (Supabase → Edge Functions → Secrets). Optional: `BRIGHTDATA_SERP_ZONE`, `BRIGHTDATA_UNLOCKER_ZONE` (otherwise the active zones are looked up), `PANTRI_ALLOWED_ORIGINS` (the Netlify URL, to lock CORS), `PANTRI_VISION_MODEL` / `PANTRI_REASONING_MODEL` to change models.
2. Supabase → Authentication → URL Configuration: add the Netlify URL (and `http://localhost:5175` for local sign-ups) to the redirect URLs.
3. Netlify: create the site, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, deploy.
