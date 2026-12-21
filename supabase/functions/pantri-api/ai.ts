// Anthropic calls for Pantri. Every call reserves a unit against pantri.limits first and is logged.
// Uses the project secret ANTHROPIC_API_KEY (shared Supabase edge-function secret).
// Haiku for reading photos and lists and planning searches; Sonnet only for scoring recipes, which weighs
// the kitchen, the diet and the recipe together. Override with the secrets PANTRI_VISION_MODEL,
// PANTRI_REASONING_MODEL and PANTRI_JUDGING_MODEL.
import Anthropic from "npm:@anthropic-ai/sdk@1.13.0";
import { consume, logCall, PublicError } from "./db.ts";

export const MODELS = {
  vision: Deno.env.get("PANTRI_VISION_MODEL") || "claude-haiku-5-5",
  reasoning: Deno.env.get("PANTRI_REASONING_MODEL") || "claude-haiku-5-5",
  judging: Deno.env.get("PANTRI_JUDGING_MODEL") || "claude-sonnet-5-5",
};

let client: Anthropic | null = null;
const getClient = () => {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new PublicError("The AI key is not configured on the server", 503);
  client ??= new Anthropic({ apiKey: key, timeout: 120_000, maxRetries: 1 });
  return client;
};

export const aiConfigured = () => !!Deno.env.get("ANTHROPIC_API_KEY");

type Content = Anthropic.ContentBlockParam[] | string;

/**
 * One structured-output call. `schema` is a JSON schema the reply must match.
 * `system` is split into a stable, cacheable part and an optional per-request part.
 */
export async function askJSON<T>(opts: {
  uid: string;
  op: string;
  limit: "vision_calls" | "llm_calls";
  model: string;
  effort: "low" | "medium" | "high";
  system: string;
  content: Content;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<T> {
  await consume(opts.uid, opts.limit);
  const c = getClient();
  let msg: any;
  try {
    msg = await (c.beta.messages as any).create({
      model: opts.model,
      max_tokens: opts.maxTokens ?? 16000,
      // on a policy decline, let the API re-run the request on a suitable fallback model
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: opts.effort, format: { type: "json_schema", schema: opts.schema } },
      system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: opts.content }],
    });
  } catch (e: any) {
    await logCall(opts.uid, { service: "anthropic", operation: opts.op, ok: false, httpStatus: e?.status, error: String(e?.message ?? e) });
    console.error(`Claude ${opts.model} ${opts.op} ->`, e?.status, String(e?.message ?? e).slice(0, 400));
    throw new PublicError(
      e?.status === 429 ? "The AI is busy right now, try again in a minute" : "The AI is unavailable right now",
      503,
    );
  }
  const usage = msg.usage ?? {};
  await logCall(opts.uid, {
    service: "anthropic",
    operation: opts.op,
    units: (usage.input_tokens ?? 0) + (usage.output_tokens ?? 0),
    ok: msg.stop_reason !== "refusal",
    error: msg.stop_reason === "refusal" ? "refusal" : undefined,
  });
  if (msg.stop_reason === "refusal") throw new PublicError("The AI couldn't handle this one", 422);
  if (msg.stop_reason === "max_tokens") throw new PublicError("The AI reply was cut off; try fewer items at once", 502);
  const text: string = (msg.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
  try {
    return JSON.parse(text) as T;
  } catch {
    const s = text.indexOf("{"), e = text.lastIndexOf("}");
    if (s >= 0 && e > s) {
      try { return JSON.parse(text.slice(s, e + 1)) as T; } catch { /* fall through */ }
    }
    console.error("Claude returned non-JSON", text.slice(0, 300));
    throw new PublicError("The AI gave an unreadable answer, please try again", 502);
  }
}

// --- small JSON-schema helpers (structured outputs need additionalProperties: false) ---
export const obj = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
export const arr = (items: unknown) => ({ type: "array", items });
export const str = { type: "string" };
export const int = { type: "integer" };
export const num = { type: "number" };
export const bool = { type: "boolean" };
export const nullable = (t: Record<string, unknown>) => ({ anyOf: [t, { type: "null" }] });
export const enumOf = (...values: string[]) => ({ type: "string", enum: values });
