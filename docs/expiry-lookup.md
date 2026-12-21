# Expiry Lookup

A ready-made table of typical shelf lives for everyday groceries. The app checks a purchased item against this table first. If the item is missing, the LLM estimates a shelf life instead. The same data is in `expiry_lookup.csv`, which `scripts/csv-to-seed.mjs` turns into the seed for `pantri.expiry_lookup`.

## How to use it

- **Days** count from the date of purchase, for the storage place shown. The app sets the expiry date to purchase date plus the range, using the low end when the item is flagged for a follow-up.
- **Items that last longer than about four weeks get no expiry** (butter, hard cheese, potatoes, onions, garlic, cranberries, pomegranate, margarine, whipping cream, unopened commercial hummus). Dry pasta, rice, canned goods, oils and spices are not in the table at all, so they never get an expiry.
- **Ask** means the app may ask a quick follow-up (for example how ripe it is, or whether the meat was frozen) because the range is short or depends on condition. Milk, sour cream and deli items follow the date printed on the package when the receipt photo or shelf photo shows one.
- **Counter, then fridge** items ripen on the counter. Their days count from the point they are ripe, so the app should ask or assume ripeness at purchase.
- Items marked with an asterisk (\*) are not read straight from the dataset. See the notes below the table.

## Table

| Item | Stored | Days | Ask |
| --- | --- | --- | --- |
| Milk (plain or flavored) \* | fridge | 7 | yes |
| Buttermilk | fridge | 7-14 |  |
| Processed cheese slices | fridge | 21-28 |  |
| Soft cheese (brie, goat, camembert) | fridge | 7-14 |  |
| Liquid coffee creamer | fridge | 21 |  |
| Cottage cheese | fridge | 14 |  |
| Cream cheese | fridge | 14 |  |
| Half-and-half | fridge | 3-4 | yes |
| Heavy cream | fridge | 10 |  |
| Sour cream \* | fridge | 14 | yes |
| Yogurt | fridge | 7-14 |  |
| Kefir | fridge | 7 |  |
| Sour-cream based dips | fridge | 14 |  |
| Whipped cream, aerosol can | fridge | 21-28 |  |
| Eggs, in shell | fridge | 21-35 |  |
| Eggs, hard-boiled | fridge | 7 |  |
| Egg whites or yolks, raw | fridge | 2-4 |  |
| Liquid egg substitute | fridge | 7 |  |
| Beef: steaks, roasts, stew meat, ribs | fridge | 3-5 | yes |
| Ground beef | fridge | 1-2 | yes |
| Lamb: chops, roasts, leg, stew meat | fridge | 3-5 | yes |
| Ground lamb | fridge | 1-2 | yes |
| Veal | fridge | 3-5 | yes |
| Ground veal | fridge | 1-2 | yes |
| Pork: chops, loin, tenderloin, roasts, ribs | fridge | 3-5 | yes |
| Ground pork | fridge | 1-2 | yes |
| Variety meats (liver, tongue) | fridge | 1-2 | yes |
| Bacon | fridge | 7 | yes |
| Hot dogs | fridge | 14 | yes |
| Raw sausage | fridge | 1-2 | yes |
| Fully cooked smoked sausage | fridge | 7 | yes |
| Pepperoni and dry sausage, sliced | fridge | 14-21 | yes |
| Ham, fully cooked, whole or half | fridge | 7 | yes |
| Ham, fully cooked, slices | fridge | 3-4 | yes |
| Ham, vacuum-packed | fridge | 14 | yes |
| Corned beef in pouch | fridge | 5-7 | yes |
| Deli meat, store-sliced | fridge | 3-5 | yes |
| Deli meat, pre-packaged | fridge | 14 |  |
| Whole chicken or turkey | fridge | 1-2 | yes |
| Chicken parts \* | fridge | 1-2 | yes |
| Ground chicken or turkey | fridge | 1-2 | yes |
| Fresh fish \* | fridge | 1-2 | yes |
| Shrimp, raw | fridge | 1-3 | yes |
| Squid | fridge | 1-3 | yes |
| Shucked clams, mussels, oysters | fridge | 3-10 | yes |
| Clams, mussels, oysters in shell | fridge | 5-10 | yes |
| Live clams, mussels, crab, oysters | fridge | 1-2 | yes |
| Live lobster | fridge | 1 | yes |
| Crab meat, fresh | fridge | 1-3 | yes |
| Crab legs | fridge | 2-4 | yes |
| Cooked shellfish | fridge | 3-4 | yes |
| Hot-smoked fish | fridge | 14-45 | yes |
| Cold-smoked fish (smoked salmon) | fridge | 14-30 | yes |
| Apples | fridge | 28-42 | yes |
| Apricots | counter, then fridge | 2-5 | yes |
| Avocados | counter, then fridge | 3-4 | yes |
| Bananas | counter | 3 | yes |
| Blueberries | fridge | 7-14 | yes |
| Blackberries and other soft berries | fridge | 3-6 | yes |
| Strawberries and raspberries \* | fridge | 3-6 | yes |
| Cherries, gooseberries, lychee | fridge | 7 | yes |
| Citrus | fridge | 10-21 | yes |
| Grapes | fridge | 7 | yes |
| Kiwi | counter, then fridge | 3-6 | yes |
| Melons, whole | fridge | 14 | yes |
| Papaya, mango, passion fruit | counter, then fridge | 7 | yes |
| Peaches, nectarines, plums, pears | counter, then fridge | 3-5 | yes |
| Pineapple | counter, then fridge | 5-7 | yes |
| Plantains | counter, then fridge | 3-5 | yes |
| Cut fruit, store-bought | fridge | 4 | yes |
| Artichokes | fridge | 7-14 | yes |
| Asparagus | fridge | 3-4 | yes |
| Green beans and peas | fridge | 3-5 | yes |
| Beets | fridge | 7-14 | yes |
| Bok choy | fridge | 2-3 | yes |
| Broccoli | fridge | 3-5 | yes |
| Brussels sprouts | fridge | 3-5 | yes |
| Cabbage | fridge | 7-14 | yes |
| Carrots and parsnips | fridge | 14-21 | yes |
| Cauliflower | fridge | 3-5 | yes |
| Celery | fridge | 7-14 | yes |
| Corn on the cob | fridge | 1-2 | yes |
| Cucumbers | fridge | 4-6 | yes |
| Eggplant | fridge | 4-7 | yes |
| Ginger root | fridge | 14-21 | yes |
| Greens (kale, chard, collards) \* | fridge | 1-4 | yes |
| Fresh herbs | fridge | 7-10 | yes |
| Leeks | fridge | 7-14 | yes |
| Lettuce: iceberg and romaine | fridge | 7-14 | yes |
| Lettuce: leaf, spinach, bagged salad \* | fridge | 3-7 | yes |
| Mushrooms | fridge | 3-7 | yes |
| Okra | fridge | 2-3 | yes |
| Spring onions | fridge | 7 | yes |
| Peppers | fridge | 4-14 | yes |
| Radishes | fridge | 10-14 | yes |
| Rhubarb | fridge | 3-7 | yes |
| Rutabaga | fridge | 14-21 | yes |
| Zucchini and summer squash | fridge | 4-5 | yes |
| Winter squash | pantry | 14-42 | yes |
| Tomatoes | counter | 7 | yes |
| Turnips | fridge | 14 | yes |
| Tofu | fridge | 7 |  |
| Guacamole | fridge | 3-4 |  |
| Hummus, fresh | fridge | 7 |  |
| Olives from an olive bar | fridge | 14 |  |
| Pate | fridge | 1-2 |  |
| Cooked pasta | fridge | 3-5 |  |
| Cooked rice | fridge | 4-6 |  |
| Soups and stews | fridge | 3-4 |  |
| Leftovers, with meat, fish or egg | fridge | 3-4 |  |
| Leftovers, vegetarian | fridge | 3-4 |  |
| Bread, rolls and buns \* | counter | 5-7 |  |

## Notes on the starred items

- **Milk, sour cream:** FoodKeeper only says to follow the package date. The 7 and 14 day figures are placeholders until a date is read from the package.
- **Chicken parts:** the FoodKeeper figure was read for bone-in breasts and applied to other parts.
- **Strawberries and raspberries:** FoodKeeper figure for soft berries applied, as the two were not read separately.
- **Greens, bagged salad:** FoodKeeper figure for salad greens applied to kale, chard and bagged salad.
- **Fresh fish and bread:** not read from the dataset. They are general estimates (fish 1 to 2 days, bread 5 to 7 days) and the LLM may adjust them.

## Sources

- [USDA FSIS FoodKeeper data, version 128](https://catalog.data.gov/dataset/fsis-foodkeeper-data), US Department of Agriculture, Food Safety and Inspection Service. Public domain (CC0). Source file: [foodkeeper.json](https://www.fsis.usda.gov/shared/data/EN/foodkeeper.json).
- Values are refrigerator storage from the date of purchase unless the Stored column says otherwise. Ranges were converted to days (one week is 7 days, one month is 30 days).
- Not covered here: freezer times, which the app does not track, and shelf-stable goods, which get no expiry.
