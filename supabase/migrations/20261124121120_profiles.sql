-- Profiles: one row per auth user, created by a trigger on sign-up.
--
-- The email is nullable because anonymous sign-ins (the Demo Session) have none.
-- It is stored trimmed and lowercased so Invite can match it exactly.
-- Users who signed up before this migration ran get a profile from the backfill at the end.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  display_name text not null,
  created_at timestamptz not null default now(),
  constraint profiles_email_normalised check (email is null or (email <> '' and email = lower(btrim(email)))),
  constraint profiles_display_name_not_blank check (btrim(display_name) <> '')
);

-- Creates the profile for one auth user. Idempotent, so the backfill can run on a live project.
create function public.create_profile(p_id uuid, p_email text, p_meta jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(lower(btrim(p_email)), '');
begin
  insert into public.profiles (id, email, display_name)
  values (
    p_id,
    v_email,
    coalesce(
      nullif(btrim(p_meta ->> 'full_name'), ''),
      nullif(btrim(p_meta ->> 'name'), ''),
      nullif(split_part(v_email, '@', 1), ''),
      'Guest'
    )
  )
  on conflict (id) do nothing;
end;
$$;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.create_profile(new.id, new.email, new.raw_user_meta_data);
  return new;
end;
$$;

revoke all on function public.create_profile(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill: the trigger only sees new sign-ups.
select public.create_profile(id, email, raw_user_meta_data) from auth.users;

-- Reads are allowed by a policy in the next migration, once Members exist.
-- Profiles are written only by the trigger above.
alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
