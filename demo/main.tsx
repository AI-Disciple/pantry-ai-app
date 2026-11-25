/**
 * Dev-only demo: open http://localhost:5175/demo.html to click through Pantri with sample data,
 * no sign-in. It patches the auth client and fetch in this page only; the real app code is unchanged
 * and the production build (index.html) never includes this file.
 */
import type { Session } from "@supabase/supabase-js";
import { functionsUrl, supabase } from "../src/lib/supabase";
import { demoCall } from "./data";

const session = {
  access_token: "demo",
  refresh_token: "demo",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600 * 24,
  user: { id: "demo", email: "demo@pantri.local", app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: "" },
} as unknown as Session;

const auth = supabase.auth as unknown as Record<string, unknown>;
auth.getSession = async () => ({ data: { session }, error: null });
auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
auth.signOut = async () => {
  alert("Demo mode: reload the page to reset the sample data. The real app is at /.");
  return { error: null };
};

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url !== functionsUrl) return realFetch(input, init);
  const { action, ...params } = JSON.parse(String(init?.body ?? "{}"));
  try {
    return Response.json(await demoCall(action, params));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
};

await import("../src/main");
