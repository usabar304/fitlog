-- Optional migration: persist secondary_muscles for custom exercises
alter table public.exercises
  add column if not exists secondary_muscles text[] not null default '{}';
