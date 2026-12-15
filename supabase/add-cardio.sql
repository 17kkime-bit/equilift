-- ---------------------------------------------------------------------------
-- Cardio: exercises get a kind (strength or cardio), and cardio_entries holds
-- time-based work (running, treadmill, stair stepper, swim, bike).
-- Safe to run more than once.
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
