-- Applied to the live database only: the schema was first created as `pantry`, then renamed when
-- the app name became Pantri. 20261125000001_pantri_schema.sql already uses the final names, so a
-- fresh database needs only that file; this one documents what was run on the shared project.
alter schema pantry rename to pantri;
alter role pantry_app rename to pantri_app;
-- then re-created pantri.current_user_id() (setting 'pantri.user_id') and pantri.consume()
-- exactly as in 20261125000001_pantri_schema.sql.
