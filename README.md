# Pantri

Pantri keeps track of what's in your kitchen and finds recipes that use it up. Take a photo of a grocery receipt or a shelf, or type a list. Pantri works out the items, guesses when each one goes off, and searches the web for real recipes that use what you have, with whatever expires soonest first.

Live at https://my-pantri.netlify.app. There's no sign-up: opening the link starts a private kitchen for you. Add an email and password under Profile if you want to use it on another device.

## How it's built

| Part | What | Where |
|---|---|---|
| Frontend | React, TypeScript, Vite. Mobile first. | repo root, hosted on Netlify |
| API | One Supabase edge function. The browser talks only to this, never to the database. | `supabase/functions/pantri-api/` |
| Database | Postgres schema `pantri` | `supabase/migrations/` |
| AI | Claude Haiku reads photos and lists and plans recipe searches. Claude Sonnet scores and adapts the recipes it finds. | `ai.ts` |
| Recipe search | Bright Data (search results and recipe pages) | `brightdata.ts` |

The database lives in a Supabase project shared with other apps, so Pantri keeps to itself:

- Its tables are in their own schema, which isn't exposed through the Supabase Data API.
- The edge function switches to a role that can only see that schema, and sets the current user on every transaction. Row-level security then returns only that user's rows.
- Nobody else (`anon`, `authenticated`, `service_role`) has any grants on it.
- Every AI and Bright Data call first takes from a daily allowance in `pantri.limits`, per user and for the whole app, and is logged in `pantri.external_calls`.

## How it decides things

**Expiry dates.** Pantri looks the item up in a table of 125 everyday groceries first ([docs/expiry-lookup.md](docs/expiry-lookup.md)). A date printed on the package wins. Anything that keeps longer than about four weeks gets no date at all. Items not in the table get an estimate from the model.

**Recipes.** A refresh first clears out old suggestions, then plans a few searches around what's expiring, reads the schema.org recipe data on each page, and scores each recipe against your kitchen and diet. It adds at most two recipes you can cook now and one idea that needs a little shopping. The thresholds are at the top of `recipes.ts`.

**I cooked this.** Takes the ingredients out of your kitchen, oldest first, and is the only thing your taste profile learns from.

## Running it locally

```powershell
npm install
copy .env.example .env.local   # add the Supabase URL and publishable key
npm run dev                     # http://localhost:5175
```

`npm run dev` also serves `/demo.html`, which runs the UI on built-in sample data with no backend.

The edge function runs on Supabase. Deploy it with:

```powershell
supabase functions deploy pantri-api
```

It needs the secrets `ANTHROPIC_API_KEY` and `BRIGHTDATA_API_TOKEN`. Optional: `PANTRI_ALLOWED_ORIGINS` to lock CORS to your site, and `PANTRI_VISION_MODEL`, `PANTRI_REASONING_MODEL` and `PANTRI_JUDGING_MODEL` to swap models.

## What's next

See [docs/roadmap.md](docs/roadmap.md).
