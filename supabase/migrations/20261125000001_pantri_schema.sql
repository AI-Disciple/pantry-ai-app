-- Pantri app: schema, role, tables and row-level security.
--
-- Isolation follows the procedure Roost (schema `jobs`) used in this shared project:
--   * every table lives in its own schema `pantri`, which is NOT exposed through the Data API;
--   * a dedicated role `pantri_app` (no login, no BYPASSRLS) is the only role with grants on it;
--   * server code (the `pantri-api` edge function) runs each request as `pantri_app` and sets the
--     acting user per transaction with  select set_config('pantri.user_id', '<uuid>', true);
--   * per-user tables only show rows whose user_id equals that setting.
-- anon, authenticated, service_role and public have no grants on the schema.

create schema if not exists pantri;
revoke all on schema pantri from public, anon, authenticated, service_role;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'pantri_app') then
    create role pantri_app nologin noinherit nosuperuser nocreatedb nocreaterole nobypassrls noreplication;
  end if;
end $$;
grant usage on schema pantri to pantri_app;
-- lets the edge function (connected as postgres) switch to pantri_app with SET LOCAL ROLE
grant pantri_app to postgres;

create or replace function pantri.current_user_id() returns uuid
language sql stable set search_path = '' as $$
  select nullif(current_setting('pantri.user_id', true), '')::uuid
$$;

create or replace function pantri.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ---------------------------------------------------------------- profiles
create table pantri.profiles (
  user_id uuid primary key default pantri.current_user_id() references auth.users(id) on delete cascade,
  display_name text check (length(display_name) <= 80),
  diet jsonb not null default '{}'::jsonb,              -- {restrictions:[], dislikes:[], notes:""}
  always_have text[] not null default '{salt,black pepper,cooking oil,olive oil,sugar,flour,water}',
  preferred_sites text[] not null default '{}',
  blocked_sites text[] not null default '{}',
  taste_profile jsonb not null default '{}'::jsonb,     -- learned only from "I cooked this"
  setup_step int not null default 0,                    -- 0..4; 4 = setup finished
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- expiry lookup (shared, read-only)
-- Loaded from expiry_lookup.csv (USDA FSIS FoodKeeper v128 plus the starred assumptions).
create table pantri.expiry_lookup (
  id int primary key,
  name text not null,
  category text not null,
  keywords text[] not null default '{}',
  store text not null,
  shelf_days_min int,
  shelf_days_max int,
  after_open_days_min int,
  after_open_days_max int,
  track_expiry boolean not null,
  ask_followup boolean not null,
  storage_tip text,
  confidence text,
  source text,
  source_note text
);

-- ---------------------------------------------------------------- items
-- Every purchase is its own row. Grouping by product_key is a display concern only.
create table pantri.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default pantri.current_user_id() references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  product_key text not null check (length(product_key) between 1 and 120),
  category text not null default 'Other',
  qty_kind text not null default 'count' check (qty_kind in ('count','level')),
  qty_count numeric(8,2) check (qty_count is null or qty_count >= 0),
  qty_unit text check (length(qty_unit) <= 30),          -- e.g. "pack", "can"; never grams
  qty_level text check (qty_level in ('full','half','little','almost_out')),
  storage text check (storage in ('fridge','crisp drawer','counter','pantry','freezer')),
  storage_tip text check (length(storage_tip) <= 200),
  purchased_on date not null default current_date,
  expires_on date,                                       -- null = not tracked (long shelf life)
  expiry_source text not null default 'none'
    check (expiry_source in ('lookup','llm','package','manual','none')),
  lookup_id int references pantri.expiry_lookup(id) on delete set null,
  source text not null default 'manual' check (source in ('receipt','shelf','manual','setup')),
  status text not null default 'active' check (status in ('active','used','gone')),
  confirmed_at timestamptz,                              -- last "still have this?" yes
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((qty_kind = 'count' and qty_count is not null) or (qty_kind = 'level' and qty_level is not null))
);
create index items_user_status_idx on pantri.items (user_id, status, expires_on);
create index items_user_key_idx on pantri.items (user_id, product_key);

-- ---------------------------------------------------------------- recipes (the living feed)
create table pantri.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default pantri.current_user_id() references auth.users(id) on delete cascade,
  section text not null check (section in ('cook_now','ideas')),
  title text not null check (length(title) between 1 and 200),
  source_url text not null,
  source_site text,
  image_url text,
  servings text,
  total_time text,
  summary text,
  ingredients jsonb not null default '[]'::jsonb,  -- [{text, name, have, item_key, swap_for, missing}]
  steps jsonb not null default '[]'::jsonb,        -- ["..."]
  edits jsonb not null default '[]'::jsonb,        -- ["Swapped X for Y you have", ...]
  missing jsonb not null default '[]'::jsonb,      -- ["..."] clean shopping list
  uses_expiring jsonb not null default '[]'::jsonb,
  score int check (score between 0 and 100),
  cuisine text,
  saved boolean not null default false,
  cooked_count int not null default 0,
  last_cooked_at timestamptz,
  touched_at timestamptz not null default now(),   -- opened, saved or cooked; used for pruning
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index recipes_user_idx on pantri.recipes (user_id, created_at desc);
create index recipes_user_url_idx on pantri.recipes (user_id, source_url);

-- ---------------------------------------------------------------- cook log (only learning signal)
create table pantri.cook_log (
  id bigint generated always as identity primary key,
  user_id uuid not null default pantri.current_user_id() references auth.users(id) on delete cascade,
  recipe_id uuid references pantri.recipes(id) on delete set null,
  title text not null,
  cuisine text,
  ingredients jsonb not null default '[]'::jsonb,
  cooked_at timestamptz not null default now()
);
create index cook_log_user_idx on pantri.cook_log (user_id, cooked_at desc);

-- ---------------------------------------------------------------- limits and external call log
create table pantri.limits (
  kind text primary key,
  per_user_per_day int,
  global_per_day int,
  note text
);
insert into pantri.limits (kind, per_user_per_day, global_per_day, note) values
  ('vision_calls',     30, 150, 'Anthropic vision calls: receipt and shelf photos'),
  ('llm_calls',       150, 600, 'Anthropic text calls: expiry estimates, planning, scoring, edits'),
  ('recipe_refresh',   12,  40, 'Recipe refresh button presses'),
  ('brightdata_calls', 80, 400, 'Bright Data requests (search pages and recipe pages)');

create table pantri.usage_counters (
  day date not null,
  scope text not null,
  kind text not null references pantri.limits(kind),
  used int not null default 0,
  primary key (day, scope, kind)
);

create table pantri.external_calls (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  service text not null check (service in ('anthropic','brightdata')),
  operation text not null,
  user_id uuid references auth.users(id) on delete set null,
  units int,
  ok boolean,
  http_status int,
  error text
);
create index external_calls_at_idx on pantri.external_calls (at);

create or replace function pantri.consume(p_kind text, p_n int default 1)
returns boolean language plpgsql set search_path = '' as $$
declare
  l pantri.limits%rowtype;
  d date := (now() at time zone 'utc')::date;
  uid uuid := pantri.current_user_id();
  g int; u int;
begin
  if p_n is null or p_n < 0 then raise exception 'bad amount'; end if;
  select * into l from pantri.limits where kind = p_kind;
  if not found then raise exception 'unknown limit %', p_kind; end if;

  insert into pantri.usage_counters (day, scope, kind) values (d, 'global', p_kind) on conflict do nothing;
  select used into g from pantri.usage_counters where day = d and scope = 'global' and kind = p_kind for update;
  if l.global_per_day is not null and g + p_n > l.global_per_day then return false; end if;

  if uid is not null then
    insert into pantri.usage_counters (day, scope, kind) values (d, uid::text, p_kind) on conflict do nothing;
    select used into u from pantri.usage_counters where day = d and scope = uid::text and kind = p_kind for update;
    if l.per_user_per_day is not null and u + p_n > l.per_user_per_day then return false; end if;
    update pantri.usage_counters set used = used + p_n where day = d and scope = uid::text and kind = p_kind;
  end if;

  update pantri.usage_counters set used = used + p_n where day = d and scope = 'global' and kind = p_kind;
  return true;
end $$;

create trigger touch before update on pantri.profiles for each row execute function pantri.touch_updated_at();
create trigger touch before update on pantri.items    for each row execute function pantri.touch_updated_at();
create trigger touch before update on pantri.recipes  for each row execute function pantri.touch_updated_at();

-- ---------------------------------------------------------------- row-level security
alter table pantri.profiles       enable row level security;
alter table pantri.expiry_lookup  enable row level security;
alter table pantri.items          enable row level security;
alter table pantri.recipes        enable row level security;
alter table pantri.cook_log       enable row level security;
alter table pantri.limits         enable row level security;
alter table pantri.usage_counters enable row level security;
alter table pantri.external_calls enable row level security;

create policy own_rows on pantri.profiles for all to pantri_app
  using (user_id = pantri.current_user_id()) with check (user_id = pantri.current_user_id());
create policy own_rows on pantri.items for all to pantri_app
  using (user_id = pantri.current_user_id()) with check (user_id = pantri.current_user_id());
create policy own_rows on pantri.recipes for all to pantri_app
  using (user_id = pantri.current_user_id()) with check (user_id = pantri.current_user_id());
create policy own_rows on pantri.cook_log for all to pantri_app
  using (user_id = pantri.current_user_id()) with check (user_id = pantri.current_user_id());

create policy server_read on pantri.expiry_lookup for select to pantri_app using (true);
create policy server_read on pantri.limits        for select to pantri_app using (true);
create policy server_all  on pantri.usage_counters for all to pantri_app using (true) with check (true);
create policy own_log     on pantri.external_calls for insert to pantri_app
  with check (user_id is null or user_id = pantri.current_user_id());

revoke all on all tables    in schema pantri from public, anon, authenticated, service_role;
revoke all on all sequences in schema pantri from public, anon, authenticated, service_role;
revoke all on all functions in schema pantri from public, anon, authenticated, service_role;

grant select on pantri.expiry_lookup, pantri.limits to pantri_app;
grant select, insert, update, delete on pantri.profiles, pantri.items, pantri.recipes, pantri.cook_log,
  pantri.usage_counters to pantri_app;
grant insert on pantri.external_calls to pantri_app;
grant usage on all sequences in schema pantri to pantri_app;
grant execute on all functions in schema pantri to pantri_app;
