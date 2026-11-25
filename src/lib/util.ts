import type { Item, Level } from "./types";

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export function addDays(iso: string, days: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysLeft(expires: string | null, today = todayISO()): number | null {
  if (!expires) return null;
  return Math.round((Date.parse(expires + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
}

export function expiryWords(d: number | null) {
  if (d == null) return "Keeps a while";
  if (d < -1) return `Expired ${-d} days ago`;
  if (d === -1) return "Expired yesterday";
  if (d === 0) return "Use today";
  if (d === 1) return "Use by tomorrow";
  return `${d} days left`;
}

export const LEVEL_LABEL: Record<Level, string> = {
  full: "Full",
  half: "Half",
  little: "A little left",
  almost_out: "Almost out",
};

export function qtyText(i: Pick<Item, "qty_kind" | "qty_count" | "qty_unit" | "qty_level">) {
  if (i.qty_kind === "level") return LEVEL_LABEL[i.qty_level ?? "full"];
  const n = i.qty_count ?? 1;
  const num = Number.isInteger(n) ? String(n) : n.toFixed(1);
  return i.qty_unit ? `${num} ${i.qty_unit}` : `× ${num}`;
}

export const STORAGE_LABEL: Record<string, string> = {
  fridge: "Fridge",
  "crisp drawer": "Crisp drawer",
  counter: "Counter",
  pantry: "Pantry",
  freezer: "Freezer",
};

/** Shrink a photo to at most `max` px on the long side and return a JPEG data URL. */
export async function resizeImage(file: File, max = 1600, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error(`Couldn't read ${file.name}. Use a JPEG, PNG or WebP photo.`);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

export function groupBy<T>(list: T[], key: (t: T) => string) {
  const map = new Map<string, T[]>();
  for (const t of list) {
    const k = key(t);
    map.set(k, [...(map.get(k) ?? []), t]);
  }
  return map;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
