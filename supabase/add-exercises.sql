-- Adds the new starter exercises. Safe to run more than once.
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
