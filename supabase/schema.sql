-- 1. Tabel gym_profiles
create table if not exists public.gym_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'commercial',
  equipment jsonb not null default '[]'::jsonb,
  plates jsonb not null default '[]'::jsonb,
  dumbbells jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 2. Tabel exercises
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  muscle_group text not null,
  equipment text[] not null default '{}',
  is_custom boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 3. Tabel routines
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  gym_profile_id uuid references public.gym_profiles(id) on delete set null,
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 4. Tabel workout_sessions
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_id uuid references public.routines(id) on delete set null,
  gym_profile_id uuid references public.gym_profiles(id) on delete set null,
  name text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  duration_seconds integer,
  sets jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 5. Aktifkan Row Level Security (RLS) di semua tabel
alter table public.gym_profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.workout_sessions enable row level security;

-- 6. Policy RLS: user hanya bisa akses data miliknya sendiri
create policy "Users manage own gym_profiles" on public.gym_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own exercises" on public.exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own routines" on public.routines
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own workout_sessions" on public.workout_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Index untuk mempercepat sync delta (updated_at)
create index if not exists idx_gym_profiles_user_updated on public.gym_profiles(user_id, updated_at);
create index if not exists idx_exercises_user_updated on public.exercises(user_id, updated_at);
create index if not exists idx_routines_user_updated on public.routines(user_id, updated_at);
create index if not exists idx_workout_sessions_user_updated on public.workout_sessions(user_id, updated_at);