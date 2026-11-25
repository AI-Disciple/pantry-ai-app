# Pantry App: Spec Sheet

A hobby project web app that turns grocery receipts into a digital kitchen inventory and suggests real recipes from what you already have, with a focus on using up food before it goes bad and shopping with intention.

## 1. Goals and Scope

**Project type:** Personal hobby project. Not for sale. No strict requirements for tests, evaluations, or hardened security. Good enough beats perfect.

**Audience:** Built for the author first. The app should be multi-user ready (other people can sign up and use it), but every user has their own private inventory. No shared households in v1.

**Success looks like:**

1. It gives new recipe ideas from what is already in the kitchen and gets the user to try new recipes.
2. It helps use up items that are expiring so less food is thrown away.
3. It helps shop smarter and less often, buying only what is needed, with a plan in mind (including meal prep).

## 2. Tech Stack and Hosting

- **Frontend and serverless functions:** Netlify (reusing existing hobby setup).
- **Backend:** Supabase for auth, Postgres database, and image storage. Row-level security so each user only sees their own data.
- **Receipt and shelf-photo reading:** a vision-capable LLM that returns structured items directly (no separate OCR pipeline).
- **Recipe fetching:** Bright Data (monthly credits already available). Request volume is low, since fetches only happen on manual refresh.
- **Recipe reasoning:** an LLM for search planning, scoring, and light edits. All LLM calls, vision and recipe reasoning alike, use Anthropic models. The API keys are already configured in the Supabase backend.
- **No background jobs.** There is no daily sweep. Everything runs on demand.

## 3. Platform and Design Direction

- **Mobile-first.** Phone is the primary device, especially for photographing receipts. The site must also work well on a laptop for browsing recipes.
- **Icon:** a simple pixel-art refrigerator, used as app icon and favicon.
- **No pop-ups or interruptions.** Anything the app wants attention on lives on the home dashboard.

## 4. Data Model Principles

- **Every purchase is its own item.** Grouping (for example one "Milk" row that expands into individual cartons) is purely a display concern.
- Each item has: cleaned-up name, category, quantity, expiry estimate, storage tip, purchase date, and source (receipt, shelf photo, or manual).
- **Quantities are hybrid:**
  - Countable things use exact counts (1 banana, 1 yogurt, 6 eggs).
  - Bulk or pourable things use fuzzy levels: full, half, a little left, almost out.
  - No gram estimates.
- **Expiry is estimated, not exact.**
  - Common items get a typical shelf life from the Expiry Lookup tab, a table of about 110 everyday groceries built from the USDA FoodKeeper dataset and cited (also supplied as a CSV file). Anything missing from the table is estimated by the LLM. Items that last several weeks or months (dry pasta, rice, canned goods) get no expiry at all, since tracking it adds nothing.
  - Shelf-life-sensitive items (produce, meat, fish, dairy) trigger a quick follow-up question about expiry.
  - Storage location (fridge, counter, crisp drawer) is considered, since it changes shelf life.
- **Pantry basics:** salt, pepper, cooking oil, and similar staples sit on an editable "always have" list that recipes can assume. They still appear in the inventory by default. Special spices (cinnamon, nutmeg, and so on) are tracked as normal inventory items.

## 5. Screens

There are four screens, plus a global add-items flow.

### 5.1 Home Dashboard

An overview, with no pop-ups:

- Items that are expiring soon or already expired.
- Suggested recipes (a short preview from the recipe screen).
- A "still have this?" card listing items the app thinks may be gone (long past expiry, or likely used up). The user swipes or taps to confirm or remove.
- A clear entry point to the add-items flow.

### 5.2 Inventory

- Everything currently owned, grouped by product (for example "Milk" expands to show each carton with its own fill level and expiry date).
- Each item shows its quantity or fill level, estimated expiry, and a small storage tip (for example "crisp drawer" or "no need to refrigerate").
- Manual edit and delete for any item.
- Add-items button available here too.

### 5.3 Recipes

A living feed (details in section 7), with a separate **Saved** section.

### 5.4 Profile and Settings

- Account basics.
- Dietary habits and restrictions (also asked in setup).
- Editable always-have pantry list.
- Preferred recipe sites (soft preference).

### 5.5 Add-Items Flow (global)

One flow, reachable from the dashboard and the inventory (for example a floating plus button on mobile). Options:

- **Receipt photo(s):** one or several images, whether one long receipt or multiple stores.
- **Shelf photo:** for stocking what is already at home.
- **Manual entry.**

After any photo upload, a **review screen** lets the user fix names, quantities, and expiry guesses and delete wrong items before anything is saved to the inventory.

## 6. Setup Flow

On first use, the app walks the user through a short setup:

1. **Dietary habits:** simple preferences and restrictions (for example no pork, vegetarian, dislikes).
2. **Current kitchen contents:** the user picks a shelf photo or manual typing, whichever they prefer. The LLM reads what it can see, then asks about common staples it did not spot (for example "I don't see potatoes, do you have any?"). Manual entry covers anything the photo cannot show.
3. **Always-have list:** confirm or edit the default pantry basics (salt, pepper, oil, and so on).
4. **Preferred recipe sites (optional)**. Can also be added later in settings.

## 7. Recipe System

The recipe screen is a living feed built from real recipes found on the web, not invented by an LLM.

### 7.1 How recipes are found

Triggered only when the user taps refresh on the recipe screen:

1. **Plan:** an LLM reads the current inventory (weighting items close to expiry), the taste profile learned from cooked recipes, and dietary rules. It decides what to hunt for, for example "quick weeknight dishes using chicken thighs, spinach and rice", rather than pulling generic recipes.
2. **Query:** the LLM turns that into a small set of targeted search queries. Preferred sites are prioritised as a soft preference for first picks, with the open web as fallback and for the later picks. Blocked sites that are set by the user in settings in the same space as preferred sites are a hard exclusion.
3. **Fetch:** Bright Data retrieves candidate recipes.
4. **Score and filter:** the LLM scores each candidate on how many ingredients are already in the kitchen, how much expiring food it uses, and how few extras must be bought. Weak candidates are dropped.
5. **Light edit:** the LLM may adjust a recipe, but only in limited ways (see 7.3).

### 7.2 Two sections on the recipe screen

| Section | What it contains | Missing ingredients |
| --- | --- | --- |
| Cook now | Recipes the user can make right away, or nearly so | None, or at most one or two |
| Ideas | New things to try, built around using up items that are close to expiring | Roughly up to five, no hard cap, applied with judgment |

The two sections use two search strategies: a tight, inventory-matched one for Cook now, and an expiry-anchored one for Ideas.

### 7.3 Allowed recipe edits

- Swapping a missing ingredient for something the user has.
- Trimming steps.
- Scaling portions.
- Small adjustments in that spirit.

No wild suggestions. The LLM stays constrained. Every recipe carries a **link to the original source** so the user can see the full original.

### 7.4 A feed that builds up over time

- Refresh **adds a small batch** (one to three new recipes split into one idea and two cook now) instead of replacing the screen, so it never gets crowded. The user can choose to refresh again which will again add recipes and run the pruning.&#32;
- **Automatic pruning:** recipes drop off when they have sat untouched for about a week, or when too large a share of their ingredients is no longer in the kitchen or has expired. That share is a variable threshold based on the recipe's total ingredient count, starting somewhere between one half and two thirds missing and tuned after real use. Pruning only runs when the user taps refresh. There is no background job. At one to three new recipes per refresh, the feed settles at around 20 recipes after a week of daily use.&#32;
- **Manual dismiss:** the user can remove any recipe. Dismissing is removal only and carries no learning signal.
- **Saved section:** the user can save recipes so they are never lost. Saved recipes are never auto-deleted.
- **Repeats are allowed.** A recipe the user has cooked can resurface later when it fits the inventory again.

### 7.5 Cooking and learning

- Tapping **I cooked this** deducts the recipe's ingredients from the inventory.
- It is also the **only learning signal** in v1: the app quietly builds a taste profile (favoured ingredients, flavours, cuisines) from what the user actually cooks. There is no like or dislike button.

### 7.6 Shopping list

Each recipe shows which ingredients are still missing, with a **copy button** that puts a clean list on the clipboard to paste into Notes or any shopping app. No in-app checklist.

## 8. Inventory Upkeep

The app avoids asking the user to log everything they eat.

- **Cooking deducts ingredients** automatically via "I cooked this".
- **"Still have this?" card** on the home dashboard surfaces items that may be gone, long past expiry, or likely used up, for quick confirm or remove. It is calm and non-blocking, never a pop-up.
- **Weekly rhythm:** because the user shops about weekly, the card is naturally dealt with whenever they open the app to add a receipt.

## 9. Later (Not in v1)

- Learning from dismissals and richer feedback such as likes and dislikes.
- Shared households and shared inventories.
- An in-app shopping checklist.
- A scheduled background sweep for recipes.

## 10. Open Questions

- Expiry lookup table: done (see the Expiry Lookup tab). Two rows, fresh fish and bread, are general estimates and could be checked against FoodKeeper later.
- Final values for the pruning thresholds. The starting points are in section 7.4 and should be tuned after real use.
- Which Anthropic model to use for vision versus recipe reasoning.
