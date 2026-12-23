create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

alter table public.profiles
  add column if not exists age integer check (age between 1 and 120),
  add column if not exists gender text check (gender in ('Laki-laki', 'Perempuan')),
  add column if not exists medical_history text not null default '';

create table if not exists public.caregiver_invites (
  token_hash text primary key,
  patient_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.caregiver_invites enable row level security;

drop policy if exists "Users can view linked patient profiles" on public.profiles;
create policy "Users can view linked patient profiles"
on public.profiles for select
using (
  exists (
    select 1 from public.caregiver_links
    where caregiver_links.patient_id = profiles.id
      and caregiver_links.caregiver_id = auth.uid()
  )
);

drop policy if exists "Patients can view linked caregiver profiles" on public.profiles;
create policy "Patients can view linked caregiver profiles"
on public.profiles for select
using (
  exists (
    select 1 from public.caregiver_links
    where caregiver_links.caregiver_id = profiles.id
      and caregiver_links.patient_id = auth.uid()
  )
);

create or replace function public.keep_profile_role_unchanged()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'Peran akun tidak dapat diubah setelah pendaftaran.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_role_immutable on public.profiles;
create trigger profiles_role_immutable
before update on public.profiles
for each row execute function public.keep_profile_role_unchanged();

create or replace function public.create_caregiver_invite()
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  new_code text;
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'patient'
  ) then
    raise exception 'Hanya akun pasien yang dapat membuat undangan.';
  end if;

  new_code := upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 12));
  insert into public.caregiver_invites (token_hash, patient_id, expires_at)
  values (encode(digest(new_code, 'sha256'), 'hex'), auth.uid(), now() + interval '30 minutes');
  return new_code;
end;
$$;

create or replace function public.redeem_caregiver_invite(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  invite_row public.caregiver_invites%rowtype;
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'caregiver'
  ) then
    raise exception 'Hanya akun pendamping yang dapat memakai undangan.';
  end if;

  select * into invite_row
  from public.caregiver_invites
  where token_hash = encode(digest(upper(trim(p_code)), 'sha256'), 'hex')
    and redeemed_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Kode tidak valid, sudah dipakai, atau kedaluwarsa.';
  end if;
  if invite_row.patient_id = auth.uid() then
    raise exception 'Akun tidak dapat dipasangkan dengan dirinya sendiri.';
  end if;
  if exists (
    select 1 from public.caregiver_links
    where caregiver_id = auth.uid() and patient_id <> invite_row.patient_id
  ) then
    raise exception 'Akun pendamping sudah terhubung dengan pasien lain.';
  end if;

  insert into public.caregiver_links (patient_id, caregiver_id)
  values (invite_row.patient_id, auth.uid())
  on conflict do nothing;

  update public.caregiver_invites
  set redeemed_by = auth.uid(), redeemed_at = now()
  where token_hash = invite_row.token_hash;
  return invite_row.patient_id;
end;
$$;

create or replace function public.unlink_caregiver(
  p_patient_id uuid,
  p_caregiver_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_caregiver_id is not null then
    if p_patient_id <> auth.uid() or not exists (
      select 1 from public.profiles where id = auth.uid() and role = 'patient'
    ) then
      raise exception 'Tidak memiliki izin memutus hubungan ini.';
    end if;
    delete from public.caregiver_links
    where patient_id = auth.uid() and caregiver_id = p_caregiver_id;
  else
    if not exists (
      select 1 from public.profiles where id = auth.uid() and role = 'caregiver'
    ) then
      raise exception 'Hanya pendamping yang dapat memutus hubungan ini.';
    end if;
    delete from public.caregiver_links
    where patient_id = p_patient_id and caregiver_id = auth.uid();
  end if;
  if not found then raise exception 'Hubungan pasien tidak ditemukan.'; end if;
end;
$$;

revoke all on function public.create_caregiver_invite() from public;
revoke all on function public.redeem_caregiver_invite(text) from public;
revoke all on function public.unlink_caregiver(uuid, uuid) from public;
grant execute on function public.create_caregiver_invite() to authenticated;
grant execute on function public.redeem_caregiver_invite(text) to authenticated;
grant execute on function public.unlink_caregiver(uuid, uuid) to authenticated;

drop policy if exists "Users can update owned medicines" on public.medicines;
drop policy if exists "Caregivers can update owned medicines" on public.medicines;
create policy "Caregivers can update owned medicines"
on public.medicines for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Users can insert own adherence" on public.adherence_history;
create policy "Users can insert own adherence"
on public.adherence_history for insert
with check (user_id = auth.uid());

