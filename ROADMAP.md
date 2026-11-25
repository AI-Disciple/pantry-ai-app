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

### Foods eaten as they are, kept out of recipe search
- Some items are eaten on their own rather than cooked with: bananas, apples, toast, spreads and jams, snacks.
- Pantri should recognise these and put them in a class of their own, for example a flag such as `eaten_as_is` on items and in `expiry_lookup`. The AI sets it when it reads a receipt or photo, and you can change it by hand.
- Recipe planning and scoring ignore these items. They should not drive searches or count as "uses expiring food".
- They still get expiry tracking and appear in "Use soon", and could get their own nudge ("eat these soon").
