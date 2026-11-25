-- Flavour/style tags per recipe (feed the taste profile when cooked) and soft dismiss, so a dismissed
-- recipe is not fetched straight back into the feed. Dismissing carries no learning signal.
alter table pantri.recipes add column if not exists tags jsonb not null default '[]'::jsonb;
alter table pantri.recipes add column if not exists dismissed_at timestamptz;
