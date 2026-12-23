alter table public.medicines
add column if not exists reminder_times text[] not null default '{}'::text[];
