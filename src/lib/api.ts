import { functionsUrl, supabase } from "./supabase";
import type { Dashboard, Draft, Item, Me, Profile, Recipe } from "./types";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function call<T>(action: string, params: Record<string, unknown> = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError("You're signed out. Sign in again.", 401);
  let res: Response;
  try {
    res = await fetch(functionsUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action, ...params }),
    });
  } catch {
    throw new ApiError("Can't reach Pantri. Check your connection.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
  return body as T;
}

type ReadResult = { items: Omit<Draft, "key">[]; purchased_on: string; missing_staples: string[] };

export const api = {
  me: () => call<Me>("me"),
  updateProfile: (profile: Partial<Profile>) => call<{ profile: Profile }>("profile.update", { profile }),
  resetTaste: () => call<{ ok: true }>("profile.reset_taste"),
  dashboard: () => call<Dashboard>("dashboard"),
  items: () => call<{ items: Item[] }>("items.list"),
  readPhotos: (mode: "receipt" | "shelf", images: string[], setup = false) =>
    call<ReadResult>("items.read", { mode, images, setup }),
  readText: (text: string, setup = false) => call<ReadResult>("items.read", { mode: "manual", text, setup }),
  addItems: (items: Partial<Draft>[]) => call<{ items: Item[] }>("items.add", { items }),
  updateItem: (id: string, item: Partial<Item>) => call<{ item: Item }>("items.update", { id, item }),
  deleteItems: (ids: string[]) => call<{ deleted: number }>("items.delete", { ids }),
  confirmItems: (ids: string[]) => call<{ confirmed: number }>("items.confirm", { ids }),
  recipes: () => call<{ recipes: Recipe[] }>("recipes.list"),
  refreshRecipes: () => call<{ added: Recipe[]; pruned: number; note?: string }>("recipes.refresh"),
  openRecipe: (id: string) => call<Recipe>("recipes.open", { id }),
  saveRecipe: (id: string, saved: boolean) => call<Recipe>("recipes.save", { id, saved }),
  dismissRecipe: (id: string) => call<{ dismissed: true }>("recipes.dismiss", { id }),
  cooked: (id: string) => call<{ cooked: true; changes: string[] }>("recipes.cooked", { id }),
};
