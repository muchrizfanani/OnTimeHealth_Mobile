create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('patient', 'caregiver')),
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  dosage text not null,
  form text not null check (form in ('Tablet', 'Kapsul', 'Sirup', 'Injeksi')),
  time text not null,
  status text not null check (status in ('taken', 'pending', 'missed', 'snoozed')) default 'pending',
  note text,
  duration text,
  frequency text,
  stock integer,
  missed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.caregiver_links (
  patient_id uuid not null references auth.users(id) on delete cascade,
  caregiver_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (patient_id, caregiver_id)
);

create table if not exists public.adherence_history (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  status text not null check (status in ('taken', 'pending', 'missed', 'snoozed')),
  reason text,
  recorded_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'role', 'patient'),
    coalesce(new.raw_user_meta_data->>'full_name', new.email)
  )
  on conflict (id) do update
  set role = excluded.role,
      full_name = excluded.full_name;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.caregiver_links enable row level security;
alter table public.adherence_history enable row level security;

create policy "Users can view own profile"
on public.profiles for select
using (id = auth.uid());

create policy "Users can update own profile"
on public.profiles for update
using (id = auth.uid())
with check (id = auth.uid());

create policy "Users can view owned medicines"
on public.medicines for select
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.caregiver_links
    where patient_id = medicines.user_id
      and caregiver_id = auth.uid()
  )
);

create policy "Users can insert own medicines"
on public.medicines for insert
with check (user_id = auth.uid());

create policy "Users can update owned medicines"
on public.medicines for update
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.caregiver_links
    where patient_id = medicines.user_id
      and caregiver_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  or exists (
    select 1 from public.caregiver_links
    where patient_id = medicines.user_id
      and caregiver_id = auth.uid()
  )
);

create policy "Users can delete own medicines"
on public.medicines for delete
using (user_id = auth.uid());

create policy "Users can view own caregiver links"
on public.caregiver_links for select
using (patient_id = auth.uid() or caregiver_id = auth.uid());

create policy "Users can create own caregiver links"
on public.caregiver_links for insert
with check (patient_id = auth.uid());

create policy "Users can remove own caregiver links"
on public.caregiver_links for delete
using (patient_id = auth.uid());

create policy "Users can view own adherence"
on public.adherence_history for select
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.caregiver_links
    where patient_id = adherence_history.user_id
      and caregiver_id = auth.uid()
  )
);

create policy "Users can insert own adherence"
on public.adherence_history for insert
with check (user_id = auth.uid());
