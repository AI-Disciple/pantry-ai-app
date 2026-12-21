import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { api, ApiError } from "./lib/api";
import { configMissing, supabase } from "./lib/supabase";
import { useRoute } from "./lib/router";
import type { Me } from "./lib/types";
import { Icon, PixelFridge, Status, Working } from "./components/ui";
import Auth from "./screens/Auth";
import Setup from "./screens/Setup";
import Home from "./screens/Home";
import Kitchen from "./screens/Kitchen";
import Recipes from "./screens/Recipes";
import RecipeDetail from "./screens/RecipeDetail";
import Profile from "./screens/Profile";
import AddItems from "./screens/AddItems";

const TABS = [
  { path: "home", label: "Home", icon: "home" },
  { path: "kitchen", label: "Kitchen", icon: "kitchen" },
  { path: "recipes", label: "Recipes", icon: "recipes" },
  { path: "me", label: "Profile", icon: "me" },
];

// Opening Pantri with no session signs you in as an anonymous user straight away, so there is no sign-up step.
// `app: pantri` keeps the user out of the other apps that share the Supabase project. The flag stops
// React's double-run of effects in development from making two users.
let anonStarted = false;
async function startAnonymous() {
  anonStarted = true;
  const { error } = await supabase.auth.signInAnonymously({ options: { data: { app: "pantri" } } });
  return error ? "Couldn't open Pantri without an account right now. Sign in, or try again in a minute." : null;
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [showSignIn, setShowSignIn] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const route = useRoute();

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (!data.session && !anonStarted) setStartError(await startAnonymous());
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const loadMe = useCallback(async () => {
    try {
      setError(null);
      setMe(await api.me());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) await supabase.auth.signOut();
      else setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (session) loadMe();
    else setMe(null);
  }, [session?.user.id, loadMe]);

  if (configMissing) {
    return (
      <div className="center-page">
        <Status kind="error">Pantri isn't configured. Copy .env.example to .env.local and fill in the Supabase URL and key.</Status>
      </div>
    );
  }
  if (session === undefined) return null;
  if (!session || showSignIn) {
    return (
      <Auth
        error={startError}
        onStart={session ? undefined : async () => setStartError(await startAnonymous())}
        onBack={session ? () => setShowSignIn(false) : undefined}
        onSignedIn={() => setShowSignIn(false)}
      />
    );
  }
  if (!me) {
    return (
      <div className="center-page">
        <div className="stack" style={{ width: "min(420px, 100%)" }}>
          {error ? (
            <>
              <Status kind="error">{error}</Status>
              <button className="btn" onClick={loadMe}>Try again</button>
            </>
          ) : <Working>Opening your kitchen…</Working>}
        </div>
      </div>
    );
  }
  if (me.profile.setup_step < 4) {
    return <Setup me={me} onProfile={(profile) => setMe({ ...me, profile })} />;
  }

  const [page = "home", sub] = route;
  const tab = TABS.some((t) => t.path === page) ? page : page === "add" ? "" : "home";

  let screen;
  if (page === "add") screen = <AddItems initialMode={(sub as "receipt" | "shelf" | "manual") ?? "receipt"} />;
  else if (page === "kitchen") screen = <Kitchen />;
  else if (page === "recipes" && sub) screen = <RecipeDetail id={sub} />;
  else if (page === "recipes") screen = <Recipes me={me} />;
  else if (page === "me") screen = <Profile me={me} onMe={setMe} user={session.user} onUseExisting={() => setShowSignIn(true)} />;
  else screen = <Home me={me} />;

  return (
    <div className="shell">
      <nav className="nav" aria-label="Main">
        <div className="nav-brand"><PixelFridge size={32} /><span className="wordmark">Pantri</span></div>
        {TABS.map((t) => (
          <a key={t.path} href={`#/${t.path}`} aria-current={tab === t.path ? "page" : undefined}>
            <Icon name={t.icon} />
            {t.label}
          </a>
        ))}
      </nav>
      <main className="main">
        <div className="topbar mobile-only">
          <PixelFridge size={28} />
          <span className="wordmark">Pantri</span>
        </div>
        {screen}
      </main>
      {page !== "add" && (
        <a className="fab" href="#/add" aria-label="Add items">
          <Icon name="plus" />
        </a>
      )}
    </div>
  );
}
