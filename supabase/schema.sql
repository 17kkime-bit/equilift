-- Equilift database schema.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: it only creates what is missing.

-- ---------------------------------------------------------------------------
-- profiles: one row per user with their body stats and daily targets.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  age            integer not null check (age between 13 and 100),
  sex            text not null check (sex in ('male', 'female')),
  height_in      numeric(5, 1) not null check (height_in > 0),
  weight_lb      numeric(6, 1) not null check (weight_lb > 0),
  activity       text not null check (activity in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  goal           text not null check (goal in ('lose', 'maintain', 'gain')),
  calorie_target integer not null check (calorie_target > 0),
  protein_g      integer not null check (protein_g >= 0),
  carbs_g        integer not null check (carbs_g >= 0),
  fat_g          integer not null check (fat_g >= 0),
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- exercises: a shared starter library (user_id is null) plus each user's own.
-- ---------------------------------------------------------------------------
create table if not exists public.exercises (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users (id) on delete cascade,
  name         text not null check (length(trim(name)) between 1 and 60),
  muscle_group text not null default 'Other'
);

create unique index if not exists exercises_library_name_idx
  on public.exercises (lower(name)) where user_id is null;

insert into public.exercises (name, muscle_group)
select v.name, v.muscle_group
from (values
  ('Bench Press', 'Chest'),
  ('Incline Dumbbell Press', 'Chest'),
  ('Back Squat', 'Legs'),
  ('Front Squat', 'Legs'),
  ('Deadlift', 'Back'),
  ('Romanian Deadlift', 'Legs'),
  ('Overhead Press', 'Shoulders'),
  ('Lateral Raise', 'Shoulders'),
  ('Barbell Row', 'Back'),
  ('Pull-Up', 'Back'),
  ('Lat Pulldown', 'Back'),
  ('Leg Press', 'Legs'),
  ('Barbell Curl', 'Arms'),
  ('Triceps Pushdown', 'Arms'),
  ('Hip Thrust', 'Legs'),
  -- Added Dec 2026: doubles each muscle group
  ('Dumbbell Bench Press', 'Chest'),
  ('Cable Fly', 'Chest'),
  ('Seated Cable Row', 'Back'),
  ('Dumbbell Row', 'Back'),
  ('Chin-Up', 'Back'),
  ('T-Bar Row', 'Back'),
  ('Bulgarian Split Squat', 'Legs'),
  ('Walking Lunge', 'Legs'),
  ('Leg Extension', 'Legs'),
  ('Lying Leg Curl', 'Legs'),
  ('Standing Calf Raise', 'Legs'),
  ('Dumbbell Shoulder Press', 'Shoulders'),
  ('Face Pull', 'Shoulders'),
  ('Hammer Curl', 'Arms'),
  ('Skull Crusher', 'Arms')
) as v (name, muscle_group)
where not exists (
  select 1 from public.exercises e where e.user_id is null and lower(e.name) = lower(v.name)
);

-- ---------------------------------------------------------------------------
-- workouts and workout_sets
-- ---------------------------------------------------------------------------
create table if not exists public.workouts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  performed_on date not null,
  notes        text,
  created_at   timestamptz not null default now()
);

create index if not exists workouts_user_date_idx on public.workouts (user_id, performed_on desc);

create table if not exists public.workout_sets (
  id          uuid primary key default gen_random_uuid(),
  workout_id  uuid not null references public.workouts (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  set_number  integer not null check (set_number > 0),
  reps        integer not null check (reps between 1 and 100),
  weight_lb   numeric(6, 1) not null check (weight_lb >= 0),
  -- Estimated one-rep max (Epley): weight x (1 + reps / 30).
  est_1rm     numeric(7, 1) generated always as (round(weight_lb * (1 + reps / 30.0), 1)) stored
);

create index if not exists workout_sets_workout_idx on public.workout_sets (workout_id);
create index if not exists workout_sets_user_exercise_idx on public.workout_sets (user_id, exercise_id);

-- ---------------------------------------------------------------------------
-- workout_templates: saved workouts ("Push Day") a user can start from again.
-- exercises is a list like [{"exercise_id": "...", "sets": [{"reps": 5, "weight": 185}]}].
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

-- ---------------------------------------------------------------------------
-- Cardio: exercises get a kind (strength or cardio), and cardio_entries holds
-- time-based work (running, treadmill, stair stepper, swim, bike).
-- ---------------------------------------------------------------------------
alter table public.exercises
  add column if not exists kind text not null default 'strength';

alter table public.exercises drop constraint if exists exercises_kind_check;
alter table public.exercises
  add constraint exercises_kind_check check (kind in ('strength', 'cardio'));

insert into public.exercises (name, muscle_group, kind)
select v.name, 'Cardio', 'cardio'
from (values ('Running'), ('Treadmill Walk'), ('Stair Stepper'), ('Swim'), ('Bike')) as v (name)
where not exists (
  select 1 from public.exercises e where e.user_id is null and lower(e.name) = lower(v.name)
);

create table if not exists public.cardio_entries (
  id          uuid primary key default gen_random_uuid(),
  workout_id  uuid not null references public.workouts (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  minutes     numeric(5, 1) not null check (minutes > 0 and minutes <= 600),
  distance    numeric(7, 2) check (distance >= 0),      -- miles, or yards for swimming
  speed_mph   numeric(4, 1) check (speed_mph >= 0 and speed_mph <= 30),
  incline_pct numeric(4, 1) check (incline_pct >= 0 and incline_pct <= 40),
  level       integer check (level between 1 and 30)
);

create index if not exists cardio_entries_workout_idx on public.cardio_entries (workout_id);

alter table public.cardio_entries enable row level security;

drop policy if exists "Own cardio: all" on public.cardio_entries;
create policy "Own cardio: all" on public.cardio_entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- food_logs: macros are saved already scaled to the serving, so the USDA API
-- never has to be called again for a saved entry.
-- ---------------------------------------------------------------------------
create table if not exists public.food_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on   date not null,
  meal       text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  fdc_id     integer,
  food_name  text not null,
  grams      numeric(7, 1) not null check (grams > 0),
  calories   numeric(7, 1) not null check (calories >= 0),
  protein_g  numeric(6, 1) not null check (protein_g >= 0),
  carbs_g    numeric(6, 1) not null check (carbs_g >= 0),
  fat_g      numeric(6, 1) not null check (fat_g >= 0),
  created_at timestamptz not null default now()
);

create index if not exists food_logs_user_date_idx on public.food_logs (user_id, eaten_on desc);

-- ---------------------------------------------------------------------------
-- meditation_sessions
-- ---------------------------------------------------------------------------
create table if not exists public.meditation_sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  done_on       date not null,
  session_type  text not null check (session_type in ('breathing', 'body_scan', 'recovery', 'sleep')),
  minutes       numeric(4, 1) not null check (minutes > 0 and minutes <= 60),
  stress_before integer not null check (stress_before between 1 and 5),
  stress_after  integer not null check (stress_after between 1 and 5),
  created_at    timestamptz not null default now()
);

create index if not exists meditation_user_date_idx on public.meditation_sessions (user_id, done_on desc);

-- ---------------------------------------------------------------------------
-- Row Level Security: each user can only read and change their own rows.
-- The starter exercise library (user_id is null) is readable by everyone logged in.
-- ---------------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.exercises           enable row level security;
alter table public.workouts            enable row level security;
alter table public.workout_sets        enable row level security;
alter table public.food_logs           enable row level security;
alter table public.meditation_sessions enable row level security;

-- profiles
drop policy if exists "Own profile: all" on public.profiles;
create policy "Own profile: all" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- exercises
drop policy if exists "Exercises: read library and own" on public.exercises;
create policy "Exercises: read library and own" on public.exercises
  for select to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

drop policy if exists "Exercises: insert own" on public.exercises;
create policy "Exercises: insert own" on public.exercises
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Exercises: delete own" on public.exercises;
create policy "Exercises: delete own" on public.exercises
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- workouts, workout_sets, food_logs, meditation_sessions: full access to own rows
drop policy if exists "Own workouts: all" on public.workouts;
create policy "Own workouts: all" on public.workouts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own sets: all" on public.workout_sets;
create policy "Own sets: all" on public.workout_sets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
  );

drop policy if exists "Own food logs: all" on public.food_logs;
create policy "Own food logs: all" on public.food_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own meditation: all" on public.meditation_sessions;
create policy "Own meditation: all" on public.meditation_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
