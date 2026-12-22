# Pantri

Pantri keeps track of what's in your kitchen and finds recipes that use it up. Take a photo of a grocery receipt or a shelf, or type a list. Pantri works out the items, guesses when each one goes off, and searches the web for real recipes that use what you have, with whatever expires soonest first.

Live at https://my-pantri.netlify.app. You can create an account with an email, or use it without one. If you started without an account, you can add an email and password later under Profile to use your kitchen on another device.

## How it's built

| Part | What | Where |
|---|---|---|
| Frontend | React, TypeScript, Vite. Mobile first. | repo root, hosted on Netlify |
| API | One Supabase edge function. The browser talks only to this, never to the database. | `supabase/functions/pantri-api/` |
| Database | Postgres on Supabase | `supabase/migrations/` |
| AI | Claude Haiku reads photos and lists and plans recipe searches. Claude Sonnet scores and adapts the recipes it finds. | `ai.ts` |
| Recipe search | Bright Data (search results and recipe pages) | `brightdata.ts` |

## How it decides things

**Expiry dates.** Pantri looks the item up in a table of 125 everyday groceries first ([docs/expiry-lookup.md](docs/expiry-lookup.md)). A date printed on the package wins. Anything that keeps longer than about four weeks gets no date at all. Items not in the table get an estimate from the model.

**Recipes.** A refresh first clears out old suggestions, then plans a few searches around what's expiring, reads the schema.org recipe data on each page, and scores each recipe against your kitchen and diet. It adds at most two recipes you can cook now and one idea that needs a little shopping. The thresholds are at the top of `recipes.ts`.

**I cooked this.** Takes the ingredients out of your kitchen, oldest first, and is the only thing your taste profile learns from.

## What's next

See [docs/roadmap.md](docs/roadmap.md).
