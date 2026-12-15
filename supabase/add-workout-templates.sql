-- ---------------------------------------------------------------------------
-- workout_templates: saved workouts ("Push Day") a user can start from again.
-- exercises is a list like [{"exercise_id": "...", "sets": [{"reps": 5, "weight": 185}]}].
-- Safe to run more than once.
-- ---------------------------------------------------------------------------
create table if not exists public.workout_templates (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (length(trim(name)) between 1 and 40),
  exercises  jsonb not null check (jsonb_typeof(exercises) = 'array'),
  updated_at timestamptz not null default now()
);

create unique index if not exists workout_templates_user_name_idx
  on public.workout_templates (user_id, lower(name));

alter table public.workout_templates enable row level security;

drop policy if exists "Own templates: all" on public.workout_templates;
create policy "Own templates: all" on public.workout_templates
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
