# Pantri roadmap

## Next: small UI update

### Item pictures instead of the big days badge
- Show a picture of the item in place of the large days-to-expiry badge in item rows (Home "Use soon", Kitchen, review screen). Use pixel-art pictures so the look matches the pixel fridge.
- Items with no picture of their own get a generic pixel icon. That could be one icon per category, with a plain fallback for everything else.
- Move days-to-expiry to the right-hand side of the row, smaller, and keep its colour coding (past, today, soon, keeps).
- Decided: the pictures are a fixed pixel-art set, made once in the same way as the fridge icon (hand-placed pixels on a small grid, the same palette). It should cover the most common foods, with one "other" icon for anything without its own picture. Later iterations add more pictures to the set. Match pictures to items through `expiry_lookup` entries or `product_key`.

### Kitchen organised by category
- Group the Kitchen by category (Dairy, Vegetables, Tins…), and let each group open and close so the list is quick to scan.
- Sort items by expiry date within each category, soonest first.
- Order the categories by their soonest-expiring item, so whatever needs attention stays near the top.
- The search box keeps working across all categories and opens the groups that match.
- Same product bought more than once: keep grouping it by `product_key` inside its category.
- Note: categories currently come from the AI as free text. Fix them to a short list first, so one category doesn't appear under two names (for example "Herbs" and "Fresh herbs").

## Later: bigger updates

### Log a dish you cooked yourself
- Write a recipe or dish, or paste a link to one you made. Pantri works out the ingredients and removes them from the kitchen, the same way "I cooked this" does.
- Reuse the existing deduction: oldest first, counts go down, fill levels step down. Show a review step before anything is removed.
- A pasted link can reuse the existing recipe-page reading (the schema.org data). Free text needs an AI step to match ingredients to kitchen items.
- This could also feed the taste profile, like "I cooked this".

### Generic ingredient names (canonical keys)
- Receipt names like "Albacore tuna in water" or "Balsamic vinegar of Modena" are fine to show, but they make matching against recipe ingredients ("tuna", "balsamic vinegar") hard.
- Every item already has a `product_key`, but the AI writes it as free text, so the same thing can end up under several keys ("tuna", "albacore tuna"). Make it a controlled vocabulary: a canonical ingredient list (key, aliases, category, `eaten_as_is`, shelf life) that `expiry_lookup` grows into.
- When reading a receipt or photo, the AI picks from keys the user already has plus the canonical list, and only proposes a new key when nothing fits. The display name stays exactly as bought.
- Recipe matching then compares canonical keys with canonical ingredient keys, with aliases for spelling and plural variants, so most of it needs no AI.
- Fits together with the fixed category list and the `eaten_as_is` flag below.

### Smaller recipe prompts (deterministic pre-matching)
- Today the whole kitchen (key, name, quantity, expiry) goes into both the plan prompt and the score prompt on every refresh.
- Cheap first step: drop the name column from the prompt (the key is enough), and write `keeps` items and quantities more compactly.
- Plan step: send only the items expiring soon, with full detail, plus the other keys as a plain comma list. It only needs to know what exists and what is urgent.
- Score step: match each candidate's ingredient lines to kitchen keys in code (canonical keys and aliases), and send the AI only the matches, the soon-expiring items, and the bare key list for swaps. The AI keeps the judgement (swaps, scoring, edits); code does the "do I have it" lookup.
- Keep the stable kitchen text at the start of the prompt so prompt caching can reuse it between the plan and score calls.
- The shelf-life table (`expiry_lookup`, 125 rows) is also sent whole to the receipt, shelf and typed-list readers. It is static and already prompt-cached, so it is cheap. If it grows a lot (see canonical keys above), match it in code first (by name and keywords) and send the AI only the likely rows, or the table's names without day ranges.
- Measure first: log input tokens per refresh. For a typical kitchen the inventory is a small share next to the fetched recipe pages, so do this when kitchens get large or costs show it matters.

### Foods eaten as they are, kept out of recipe search
- Some items are eaten on their own rather than cooked with: bananas, apples, toast, spreads and jams, snacks.
- Pantri should recognise these and put them in a class of their own, for example a flag such as `eaten_as_is` on items and in `expiry_lookup`. The AI sets it when it reads a receipt or photo, and you can change it by hand.
- Recipe planning and scoring ignore these items. They should not drive searches or count as "uses expiring food".
- They still get expiry tracking and appear in "Use soon", and could get their own nudge ("eat these soon").
