-- Pantri signups carry user metadata app = 'pantri'. Like Roost ('job-tracker'), they should not get
-- a Dream Journal row in public.profiles. Pantri creates its own pantri.profiles row on first use.
--
-- Revert (the function as read from the database on 2026-11-25, before this change):
--   CREATE OR REPLACE FUNCTION public.handle_new_user()
--    RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
--   AS $function$
--   begin
--     if coalesce(new.raw_user_meta_data ->> 'app', '') = 'job-tracker' then
--       return new;
--     end if;
--     insert into public.profiles (id, display_name)
--     values (new.id, new.raw_user_meta_data ->> 'display_name')
--     on conflict (id) do nothing;
--     return new;
--   end $function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if coalesce(new.raw_user_meta_data ->> 'app', '') in ('job-tracker', 'pantri') then
    return new;
  end if;
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;
  return new;
end $function$;
