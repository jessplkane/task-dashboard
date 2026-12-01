-- Projects and Members, their helper functions, policies, and the two
-- functions that write them: create_project and invite_member.
--
-- Clients never insert into projects or members directly. Those writes go
-- through the functions below, which is what keeps "exactly one Owner" true.

create type public.project_role as enum ('owner', 'member');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  -- Fixed at creation. Deleting the Owner's account deletes the Project.
  owner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint projects_name_length check (char_length(btrim(name)) between 1 and 100),
  constraint projects_description_length check (char_length(description) <= 2000)
);

create table public.members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.project_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- At most one Owner row per Project. create_project inserts it with the Project.
create unique index members_one_owner_per_project on public.members (project_id) where role = 'owner';
create index members_user_id_idx on public.members (user_id);

-- Policy helpers. They are security definer so a policy on one table can read
-- another without recursing into that table's own policies.

create function public.is_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.project_id = p_project_id and m.user_id = (select auth.uid())
  );
$$;

create function public.is_project_owner(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project_id and p.owner_id = (select auth.uid())
  );
$$;

create function public.shares_project_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.members mine
    join public.members theirs on theirs.project_id = mine.project_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id
  );
$$;

-- Row-level security. Only signed-in users have any access; anonymous sign-ins
-- (the Demo Session) are signed-in users with the authenticated role.

alter table public.projects enable row level security;
alter table public.members enable row level security;

revoke all on public.projects, public.members from anon, authenticated;

-- owner_id, id and created_at are not updatable, so the Owner cannot change.
grant select, delete on public.projects to authenticated;
grant update (name, description) on public.projects to authenticated;
-- No insert or update on members: roles never change, and rows are added only by invite_member.
grant select, delete on public.members to authenticated;

create policy projects_select on public.projects
  for select to authenticated
  using (public.is_member(id));

create policy projects_update on public.projects
  for update to authenticated
  using (public.is_member(id))
  with check (public.is_member(id));

create policy projects_delete on public.projects
  for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy members_select on public.members
  for select to authenticated
  using (public.is_member(project_id));

-- The Owner removes Members, never the Owner row.
create policy members_delete on public.members
  for delete to authenticated
  using (role = 'member' and public.is_project_owner(project_id));

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.shares_project_with(id));

-- Functions

-- Creates a Project and makes the caller its Owner and a Member, in one transaction.
create function public.create_project(p_name text, p_description text default null)
returns public.projects
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_project public.projects;
begin
  if v_user_id is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  insert into public.projects (name, description, owner_id)
  values (btrim(p_name), nullif(btrim(p_description), ''), v_user_id)
  returning * into v_project;

  insert into public.members (project_id, user_id, role)
  values (v_project.id, v_user_id, 'owner');

  return v_project;
end;
$$;

-- Adds an existing User to a Project by exact, trimmed, lowercased email.
-- Errors, by SQLSTATE:
--   42501  the caller is not a Member of the Project
--   TD001  no User has that email
--   TD002  that User is already a Member
create function public.invite_member(p_project_id uuid, p_email text)
returns public.members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_user_id uuid;
  v_member public.members;
begin
  if not public.is_member(p_project_id) then
    raise exception 'not a member of this project' using errcode = '42501';
  end if;

  select p.id into v_user_id from public.profiles p where p.email = v_email;
  if v_user_id is null then
    raise exception 'no such user' using errcode = 'TD001';
  end if;

  insert into public.members (project_id, user_id, role)
  values (p_project_id, v_user_id, 'member')
  on conflict do nothing
  returning * into v_member;

  if not found then
    raise exception 'already a member' using errcode = 'TD002';
  end if;

  return v_member;
end;
$$;

revoke all on function
  public.is_member(uuid),
  public.is_project_owner(uuid),
  public.shares_project_with(uuid),
  public.create_project(text, text),
  public.invite_member(uuid, text)
from public, anon;

grant execute on function
  public.is_member(uuid),
  public.is_project_owner(uuid),
  public.shares_project_with(uuid),
  public.create_project(text, text),
  public.invite_member(uuid, text)
to authenticated;
