-- Profiles: one row per auth user, created by a trigger on sign-up.
--
-- The email is nullable because anonymous sign-ins (the Demo Session) have none.
-- It is stored trimmed and lowercased so Invite can match it exactly.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  display_name text not null,
  created_at timestamptz not null default now(),
  constraint profiles_email_normalised check (email is null or (email <> '' and email = lower(btrim(email)))),
  constraint profiles_display_name_not_blank check (btrim(display_name) <> '')
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(lower(btrim(new.email)), '');
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    v_email,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(v_email, '@', 1), ''),
      'Guest'
    )
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Reads are allowed by a policy in the next migration, once Members exist.
-- Profiles are written only by the trigger above.
alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
