/**
 * Demo data: an in-memory stand-in for the pantri-api function, used only by demo.html in dev.
 * Nothing here touches Supabase, Anthropic or Bright Data, and everything resets on reload.
 */
import type { Dashboard, Draft, Ingredient, Item, Me, Profile, Recipe } from "../src/lib/types";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return iso(d);
};
const today = () => day(0);
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
let seq = 0;
const newId = () => `demo-${++seq}`;

function item(p: Partial<Item> & { name: string; category: string }, boughtAgo: number, expiresIn: number | null): Item {
  return {
    id: newId(),
    product_key: p.name.toLowerCase().replace(/[^a-z]+/g, " ").trim(),
    qty_kind: "count",
    qty_count: 1,
    qty_unit: null,
    qty_level: null,
    storage: "fridge",
    storage_tip: null,
    purchased_on: day(-boughtAgo),
    expires_on: expiresIn == null ? null : day(expiresIn),
    expiry_source: expiresIn == null ? "none" : "lookup",
    lookup_id: null,
    source: "receipt",
    status: "active",
    confirmed_at: null,
    ...p,
  };
}

let items: Item[] = [
  item({ name: "Spinach", category: "Vegetables", storage: "crisp drawer", qty_unit: "bag" }, 4, 0),
  item({ name: "Greek yoghurt", category: "Dairy", qty_kind: "level", qty_count: null, qty_level: "half" }, 6, 1),
  item({ name: "Chicken thighs", category: "Meat", qty_count: 500, qty_unit: "g", storage_tip: "Bottom shelf" }, 1, 1),
  item({ name: "Mushrooms", category: "Vegetables", qty_count: 250, qty_unit: "g", storage_tip: "Paper bag, fridge" }, 3, 2),
  item({ name: "Fresh basil", category: "Herbs", storage: "counter", storage_tip: "In a glass of water" }, 2, 3),
  item({ name: "Milk", category: "Dairy", qty_kind: "level", qty_count: null, qty_level: "little" }, 5, -1),
  item({ name: "Bell peppers", category: "Vegetables", qty_count: 3, storage: "crisp drawer" }, 2, 6),
  item({ name: "Bell peppers", category: "Vegetables", qty_count: 2, storage: "crisp drawer" }, 9, 2),
  item({ name: "Eggs", category: "Eggs", qty_count: 8 }, 7, 18),
  item({ name: "Cheddar", category: "Dairy", qty_count: 200, qty_unit: "g" }, 8, 21),
  item({ name: "Lemons", category: "Fruit", qty_count: 2, storage: "counter" }, 4, 10),
  item({ name: "Bananas", category: "Fruit", qty_count: 4, storage: "counter" }, 2, 4),
  item({ name: "Tomatoes", category: "Vegetables", qty_count: 5, storage: "counter" }, 3, 5),
  item({ name: "Sourdough loaf", category: "Bakery", storage: "counter", expiry_source: "llm" }, 2, 3),
  item({ name: "Frozen peas", category: "Frozen", storage: "freezer", qty_kind: "level", qty_count: null, qty_level: "full" }, 30, null),
  item({ name: "Basmati rice", category: "Grains", storage: "pantry", qty_kind: "level", qty_count: null, qty_level: "half" }, 40, null),
  item({ name: "Chickpeas", category: "Tins", storage: "pantry", qty_count: 2, qty_unit: "tins" }, 20, null),
  item({ name: "Coconut milk", category: "Tins", storage: "pantry", qty_count: 1, qty_unit: "tin" }, 20, null),
  // the app suspects these are gone, so they show under "Still have these?"
  item({ name: "Cream", category: "Dairy", qty_count: 1, qty_unit: "pot" }, 16, -6),
  item({ name: "Coriander", category: "Herbs", storage: "crisp drawer" }, 14, -5),
];

let profile: Profile = {
  user_id: "demo",
  display_name: "Sam",
  diet: { restrictions: [], dislikes: ["olives"], notes: "" },
  always_have: ["salt", "black pepper", "olive oil", "butter", "garlic", "onions", "flour", "sugar", "soy sauce"],
  preferred_sites: ["bbcgoodfood.com"],
  blocked_sites: [],
  taste_profile: {
    cooked: 3,
    ingredients: { chicken: 2, spinach: 2, lemon: 1, chickpeas: 1 },
    cuisines: { Indian: 2, Italian: 1 },
    flavours: { garlicky: 2, creamy: 1, spicy: 1 },
    recent: ["Chickpea and spinach curry"],
  },
  setup_step: 4,
};

const ing = (text: string, status: Ingredient["status"], item_key: string | null = null): Ingredient =>
  ({ text, status, item_key, swap_for: null, use: status === "have" ? "some" : "none", use_count: null });

let recipes: Recipe[] = [
  {
    id: "r1", section: "cook_now", title: "Creamy chicken, spinach and mushroom skillet",
    source_url: "https://example.com/recipes/chicken-spinach-mushroom", source_site: "example.com",
    image_url: null, servings: "4", total_time: "35 min", cuisine: "Italian",
    summary: "One pan, about half an hour, and it uses up the spinach and mushrooms before they turn.",
    ingredients: [
      ing("500g chicken thighs, boneless", "have", "chicken thighs"),
      ing("250g mushrooms, sliced", "have", "mushrooms"),
      ing("2 large handfuls spinach", "have", "spinach"),
      ing("3 tbsp Greek yoghurt (instead of double cream)", "have", "greek yoghurt"),
      ing("2 garlic cloves", "basic"),
      ing("1 tbsp olive oil", "basic"),
      ing("Salt and pepper", "basic"),
    ],
    steps: [
      "Season the chicken and brown it in the oil for 6 to 7 minutes a side. Lift it out.",
      "Fry the mushrooms in the same pan until golden, then add the garlic for a minute.",
      "Take the pan off the heat and stir in the yoghurt so it doesn't split, then wilt in the spinach.",
      "Return the chicken, warm through gently and serve.",
    ],
    edits: ["Swapped double cream for Greek yoghurt, which you have", "Left out the parmesan (optional in the original)"],
    missing: [], uses_expiring: ["Spinach", "Chicken thighs", "Mushrooms"], score: 0.92,
    tags: ["one pan"], saved: false, cooked_count: 0, last_cooked_at: null, created_at: new Date().toISOString(),
  },
  {
    id: "r2", section: "cook_now", title: "Shakshuka with peppers and tomatoes",
    source_url: "https://example.com/recipes/shakshuka", source_site: "example.com",
    image_url: null, servings: "2", total_time: "30 min", cuisine: "Middle Eastern",
    summary: "Eggs poached in a pepper and tomato sauce. Good with the sourdough.",
    ingredients: [
      ing("2 bell peppers, sliced", "have", "bell peppers"),
      ing("4 tomatoes, chopped", "have", "tomatoes"),
      ing("4 eggs", "have", "eggs"),
      ing("1 tsp ground cumin", "missing"),
      ing("1 onion", "basic"),
      ing("2 garlic cloves", "basic"),
      ing("Sourdough, to serve", "have", "sourdough loaf"),
    ],
    steps: [
      "Soften the onion and peppers in oil for 8 minutes.",
      "Add the garlic and cumin, then the tomatoes. Simmer 10 minutes until thick.",
      "Make four wells, crack in the eggs, cover and cook until the whites set.",
      "Serve from the pan with toasted sourdough.",
    ],
    edits: ["Fresh tomatoes instead of a tin, since yours need using"],
    missing: ["ground cumin"], uses_expiring: ["Bell peppers", "Sourdough loaf"], score: 0.84,
    tags: ["vegetarian"], saved: false, cooked_count: 1, last_cooked_at: day(-12), created_at: new Date().toISOString(),
  },
  {
    id: "r3", section: "ideas", title: "Thai green curry with chickpeas",
    source_url: "https://example.com/recipes/green-curry-chickpeas", source_site: "example.com",
    image_url: null, servings: "4", total_time: "40 min", cuisine: "Thai",
    summary: "Something new: you like chickpeas and creamy curries, and the basil needs using.",
    ingredients: [
      ing("2 tins chickpeas", "have", "chickpeas"),
      ing("1 tin coconut milk", "have", "coconut milk"),
      ing("Handful fresh basil", "have", "fresh basil"),
      ing("3 tbsp green curry paste", "missing"),
      ing("1 lime", "missing"),
      ing("Basmati rice, to serve", "have", "basmati rice"),
    ],
    steps: [
      "Fry the curry paste for a minute, then pour in the coconut milk.",
      "Add the chickpeas and simmer for 15 minutes.",
      "Finish with lime juice and torn basil. Serve over rice.",
    ],
    edits: [], missing: ["green curry paste", "lime"], uses_expiring: ["Fresh basil"], score: 0.71,
    tags: [], saved: false, cooked_count: 0, last_cooked_at: null, created_at: new Date().toISOString(),
  },
  {
    id: "r4", section: "cook_now", title: "Chickpea and spinach curry",
    source_url: "https://example.com/recipes/chickpea-spinach-curry", source_site: "example.com",
    image_url: null, servings: "4", total_time: "25 min", cuisine: "Indian",
    summary: "A weeknight favourite you've saved.",
    ingredients: [
      ing("1 tin chickpeas", "have", "chickpeas"),
      ing("200g spinach", "have", "spinach"),
      ing("1 tin coconut milk", "have", "coconut milk"),
      ing("2 tsp garam masala", "missing"),
      ing("1 onion", "basic"),
    ],
    steps: ["Soften the onion, add the spice.", "Add chickpeas and coconut milk, simmer 10 minutes.", "Stir in the spinach until wilted."],
    edits: [], missing: ["garam masala"], uses_expiring: ["Spinach"], score: 0.8,
    tags: [], saved: true, cooked_count: 2, last_cooked_at: day(-5), created_at: new Date().toISOString(),
  },
];

const active = () => items.filter((i) => i.status === "active");
const owned = (key: string | null) => !!key && active().some((i) => i.product_key === key);

function live(r: Recipe): Recipe {
  const ingredients = r.ingredients.map((g) => ({ ...g, have_now: g.status === "basic" || (g.status !== "missing" && owned(g.item_key)) }));
  const missing_now = ingredients.filter((g) => !g.have_now).map((g) => g.text);
  return { ...r, ingredients, missing_now };
}

function stillHave(): Item[] {
  return active().filter((i) => i.expires_on && i.expires_on < day(-2) && !i.confirmed_at);
}

function dashboard(): Dashboard {
  const t = today();
  const expiring = active()
    .filter((i) => i.expires_on && i.expires_on <= day(3) && i.expires_on >= day(-2))
    .sort((a, b) => a.expires_on!.localeCompare(b.expires_on!) || a.name.localeCompare(b.name));
  const feed = recipes
    .slice()
    .sort((a, b) => Number(b.section === "cook_now") - Number(a.section === "cook_now") || (b.score ?? 0) - (a.score ?? 0))
    .slice(0, 4);
  return { today: t, expiring, still_have: stillHave(), recipes: feed, item_count: active().length };
}

/** What a photo or typed list "reads" as in demo mode. */
function read(params: Record<string, unknown>) {
  const mode = params.mode as "receipt" | "shelf" | "manual";
  const draft = (name: string, category: string, days: number | null, extra: Partial<Draft> = {}): Omit<Draft, "key"> => ({
    name, product_key: name.toLowerCase(), category, qty_kind: "count", qty_count: 1, qty_unit: null, qty_level: null,
    storage: "fridge", storage_tip: null, purchased_on: today(), expires_on: days == null ? null : day(days),
    expiry_source: days == null ? "none" : "lookup", lookup_id: null, source: mode, lookup_name: null, followup: null, ...extra,
  });
  let drafts: Omit<Draft, "key">[];
  if (mode === "manual") {
    const names = String(params.text ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    drafts = names.map((n) => draft(n.charAt(0).toUpperCase() + n.slice(1), "Other", 7, { expiry_source: "llm" }));
  } else {
    drafts = [
      draft("Salmon fillets", "Fish", 2, { qty_count: 2 }),
      draft("Broccoli", "Vegetables", 5, { storage: "crisp drawer" }),
      draft("Strawberries", "Fruit", 3, {
        followup: {
          question: "How ripe are the strawberries?",
          options: [{ label: "Firm", days: 4 }, { label: "Ripe", days: 2 }, { label: "Very soft", days: 1 }],
        },
      }),
      draft("Pasta", "Grains", null, { storage: "pantry" }),
      draft("Butter", "Dairy", 28),
    ];
  }
  return { items: drafts, purchased_on: today(), missing_staples: mode === "receipt" ? ["eggs", "milk"] : [] };
}

export async function demoCall<T>(action: string, params: Record<string, unknown>): Promise<T> {
  await wait(action === "items.read" ? 1200 : action === "recipes.refresh" ? 1800 : 200);
  const out = ((): unknown => {
    switch (action) {
      case "me":
        return { profile, email: "demo@pantri.local", config: { ai: true, recipes: true, models: { vision: "demo data", reasoning: "demo data" } } } satisfies Me;
      case "profile.update":
        profile = { ...profile, ...(params.profile as Partial<Profile>) };
        return { profile };
      case "profile.reset_taste":
        profile = { ...profile, taste_profile: {} };
        return { ok: true };
      case "dashboard":
        return dashboard();
      case "items.list":
        return { items: active() };
      case "items.read":
        return read(params);
      case "items.add": {
        const added = (params.items as Partial<Draft>[]).map((d) => {
          const { key: _k, followup: _f, followup_answer: _a, lookup_name: _l, ...rest } = d as Draft;
          return { ...item({ name: d.name ?? "Item", category: d.category ?? "Other" }, 0, null), ...rest, id: newId(), status: "active", confirmed_at: null } as Item;
        });
        items = [...items, ...added];
        return { items: added };
      }
      case "items.update": {
        const id = params.id as string;
        items = items.map((i) => (i.id === id ? { ...i, ...(params.item as Partial<Item>), id } : i));
        return { item: items.find((i) => i.id === id) };
      }
      case "items.delete": {
        const ids = params.ids as string[];
        items = items.map((i) => (ids.includes(i.id) ? { ...i, status: "gone" } : i));
        return { deleted: ids.length };
      }
      case "items.confirm": {
        const ids = params.ids as string[];
        items = items.map((i) => (ids.includes(i.id) ? { ...i, confirmed_at: new Date().toISOString() } : i));
        return { confirmed: ids.length };
      }
      case "recipes.list":
        return { recipes: recipes.map(live) };
      case "recipes.refresh":
        return { added: [], pruned: 0, note: "Demo mode doesn't search the web. These are sample recipes." };
      case "recipes.open":
      case "recipes.save": {
        const id = params.id as string;
        if (action === "recipes.save") recipes = recipes.map((r) => (r.id === id ? { ...r, saved: !!params.saved } : r));
        const r = recipes.find((x) => x.id === id);
        if (!r) throw new Error("That recipe is gone.");
        return live(r);
      }
      case "recipes.dismiss":
        recipes = recipes.filter((r) => r.id !== params.id);
        return { dismissed: true };
      case "recipes.cooked": {
        const r = recipes.find((x) => x.id === params.id);
        if (!r) throw new Error("That recipe is gone.");
        recipes = recipes.map((x) => (x.id === r.id ? { ...x, cooked_count: x.cooked_count + 1, last_cooked_at: today() } : x));
        const changes: string[] = [];
        for (const g of r.ingredients) {
          if (g.status !== "have" || !g.item_key) continue;
          const it = active().filter((i) => i.product_key === g.item_key).sort((a, b) => a.purchased_on.localeCompare(b.purchased_on))[0];
          if (!it) continue;
          items = items.map((i) => (i.id === it.id ? { ...i, status: "used" } : i));
          changes.push(`${it.name} used up`);
        }
        profile = { ...profile, taste_profile: { ...profile.taste_profile, cooked: (profile.taste_profile.cooked ?? 0) + 1 } };
        return { cooked: true, changes };
      }
      default:
        throw new Error(`Demo mode doesn't handle "${action}".`);
    }
  })();
  return structuredClone(out) as T;
}
