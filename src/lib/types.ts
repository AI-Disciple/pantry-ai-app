export type Level = "full" | "half" | "little" | "almost_out";
export type Storage = "fridge" | "crisp drawer" | "counter" | "pantry" | "freezer";

export type Item = {
  id: string;
  name: string;
  product_key: string;
  category: string;
  qty_kind: "count" | "level";
  qty_count: number | null;
  qty_unit: string | null;
  qty_level: Level | null;
  storage: Storage | null;
  storage_tip: string | null;
  purchased_on: string;
  expires_on: string | null;
  expiry_source: "lookup" | "llm" | "package" | "manual" | "none";
  lookup_id: number | null;
  source: "receipt" | "shelf" | "manual" | "setup";
  status: string;
  confirmed_at: string | null;
};

export type Followup = { question: string; options: { label: string; days: number }[] };

/** An item read from a photo or typed list, not saved yet. */
export type Draft = Omit<Item, "id" | "status" | "confirmed_at"> & {
  key: string;
  lookup_name: string | null;
  followup: Followup | null;
  followup_answer?: string;
};

export type Profile = {
  user_id: string;
  display_name: string | null;
  diet: { restrictions?: string[]; dislikes?: string[]; notes?: string };
  always_have: string[];
  preferred_sites: string[];
  blocked_sites: string[];
  taste_profile: {
    cooked?: number;
    ingredients?: Record<string, number>;
    cuisines?: Record<string, number>;
    flavours?: Record<string, number>;
    recent?: string[];
  };
  setup_step: number;
};

export type Ingredient = {
  text: string;
  status: "have" | "basic" | "swap" | "missing";
  item_key: string | null;
  swap_for: string | null;
  use: "all" | "some" | "none";
  use_count: number | null;
  have_now?: boolean;
};

export type Recipe = {
  id: string;
  section: "cook_now" | "ideas";
  title: string;
  source_url: string;
  source_site: string | null;
  image_url: string | null;
  servings: string | null;
  total_time: string | null;
  summary: string | null;
  ingredients: Ingredient[];
  steps: string[];
  edits: string[];
  missing: string[];
  missing_now?: string[];
  uses_expiring: string[];
  score: number | null;
  cuisine: string | null;
  tags: string[];
  saved: boolean;
  cooked_count: number;
  last_cooked_at: string | null;
  created_at: string;
};

export type Me = {
  profile: Profile;
  email: string | null;
  config: { ai: boolean; recipes: boolean; models: { vision: string; reasoning: string; judging?: string } };
};

export type Dashboard = {
  today: string;
  expiring: Item[];
  still_have: Item[];
  recipes: Pick<Recipe, "id" | "section" | "title" | "source_site" | "image_url" | "total_time" | "missing" | "uses_expiring" | "score" | "saved">[];
  item_count: number;
};
