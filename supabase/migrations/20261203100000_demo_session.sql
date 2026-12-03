-- Demo Session: seeded personas, the sandbox seeding function, persona-only Invite
-- lookup for anonymous visitors, and a scheduled cleanup of stale sandboxes.
--
-- A visitor signs in anonymously and calls start_demo_session, which gives them a private
-- Project. Nothing is shared between visitors except the four persona Users below.

-- Personas -------------------------------------------------------------------------------

-- Four fixed Users that populate every sandbox. They are real auth rows, so they have
-- Profiles and can be Members and Assignees like anyone else, but nobody can sign in as
-- one: there is no password or identity, and banned_until is far in the future.
-- The addresses use the reserved .invalid TLD, so no mail to one is ever delivered.
insert into auth.users (
  instance_id, id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, banned_until, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', 'dea00000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'alex@demo.invalid', now(), '{"provider": "demo", "providers": ["demo"]}', '{"full_name": "Alex Rivera"}', '9999-12-31', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'dea00000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'sam@demo.invalid', now(), '{"provider": "demo", "providers": ["demo"]}', '{"full_name": "Sam Okafor"}', '9999-12-31', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'dea00000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
   'priya@demo.invalid', now(), '{"provider": "demo", "providers": ["demo"]}', '{"full_name": "Priya Nair"}', '9999-12-31', now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'dea00000-0000-4000-8000-000000000004', 'authenticated', 'authenticated',
   'jordan@demo.invalid', now(), '{"provider": "demo", "providers": ["demo"]}', '{"full_name": "Jordan Meyer"}', '9999-12-31', now(), now());

-- Which Users are personas, in a stable order. The first is the Owner when the visitor
-- chooses Member. The three with joins_sandbox are Members of every sandbox; the fourth
-- is the one the visitor can Invite.
create table public.demo_personas (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  rank smallint not null unique,
  joins_sandbox boolean not null
);

insert into public.demo_personas (user_id, rank, joins_sandbox) values
  ('dea00000-0000-4000-8000-000000000001', 1, true),
  ('dea00000-0000-4000-8000-000000000002', 2, true),
  ('dea00000-0000-4000-8000-000000000003', 3, true),
  ('dea00000-0000-4000-8000-000000000004', 4, false);

-- Only the functions below read it.
alter table public.demo_personas enable row level security;
revoke all on public.demo_personas from anon, authenticated;

-- Whether the caller signed in anonymously. Read from the token, which GoTrue signs, so a
-- client cannot claim it.
create function public.is_demo_session()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

-- Invite ------------------------------------------------------------------------------------

-- invite_member from the Members migration, changed so that a Demo Session finds only the
-- personas. A real User's email gets the same TD001 as an unknown one, so a visitor cannot
-- probe which addresses have accounts.
create or replace function public.invite_member(p_project_id uuid, p_email text)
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

  select p.id into v_user_id
  from public.profiles p
  where p.email = v_email
    and (
      not public.is_demo_session()
      or exists (select 1 from public.demo_personas d where d.user_id = p.id)
    );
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

-- The email of a persona who is not yet a Member of the Project, for the Invite form to
-- suggest. Null outside a Demo Session, for a non-Member, or once every persona is in.
create function public.demo_invite_hint(p_project_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.email
  from public.demo_personas d
  join public.profiles p on p.id = d.user_id
  where public.is_demo_session()
    and public.is_member(p_project_id)
    and not exists (
      select 1 from public.members m
      where m.project_id = p_project_id and m.user_id = d.user_id
    )
  order by d.rank
  limit 1;
$$;

-- Seeding ---------------------------------------------------------------------------------

-- Creates the caller's sandbox Project and fills it. With p_role 'owner' the caller owns it;
-- with 'member' the first persona does and the caller is a Member. Either way the personas
-- with joins_sandbox are Members too.
-- Errors, by SQLSTATE:
--   28000  not signed in
--   42501  the caller is not a Demo Session (not an anonymous sign-in)
--   TD003  the caller already has a Project, so the sandbox exists
create function public.start_demo_session(p_role public.project_role)
returns public.projects
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_owner_id uuid;
  v_project public.projects;
  v_alex uuid := 'dea00000-0000-4000-8000-000000000001';
  v_sam uuid := 'dea00000-0000-4000-8000-000000000002';
  v_priya uuid := 'dea00000-0000-4000-8000-000000000003';
begin
  if v_user_id is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_demo_session() then
    raise exception 'only a demo session can start a sandbox' using errcode = '42501';
  end if;
  if exists (select 1 from public.members m where m.user_id = v_user_id) then
    raise exception 'demo session already started' using errcode = 'TD003';
  end if;

  select d.user_id into v_owner_id from public.demo_personas d order by d.rank limit 1;
  if p_role = 'owner' then
    v_owner_id := v_user_id;
  end if;

  insert into public.projects (name, description, owner_id)
  values (
    'Website relaunch',
    'A sample project with a few teammates. Everything here is yours to change; it is deleted after a day.',
    v_owner_id
  )
  returning * into v_project;

  -- Members. created_at is staggered so the Members panel lists them in a fixed order:
  -- the Owner, then the visitor, then the personas by rank.
  insert into public.members (project_id, user_id, role, created_at)
  values (v_project.id, v_owner_id, 'owner', now());

  if v_owner_id <> v_user_id then
    insert into public.members (project_id, user_id, role, created_at)
    values (v_project.id, v_user_id, 'member', now() + interval '1 millisecond');
  end if;

  insert into public.members (project_id, user_id, role, created_at)
  select v_project.id, d.user_id, 'member', now() + d.rank * interval '2 milliseconds'
  from public.demo_personas d
  where d.joins_sandbox and d.user_id <> v_owner_id;

  -- Tasks: every Status and Priority appears, one is Overdue (Deadline in the past, not Done)
  -- and one is assigned to the visitor. Other Deadlines are days away, so the viewer's
  -- timezone cannot tip them into Overdue. Position keys are what generateNKeysBetween
  -- (lib/ordering.ts) returns for four keys in an empty column, because SQL cannot call it.
  -- created_by is set explicitly: tasks_insert's check would otherwise rely on auth.uid().
  insert into public.tasks
    (project_id, title, description, status, priority, deadline, assignee_id, position, created_by)
  values
    (v_project.id, 'Fix broken checkout redirect', 'Customers land on a 404 after paying.',
     'todo', 'high', current_date - 4, v_sam, 'a0', v_owner_id),
    (v_project.id, 'Draft launch announcement', 'Two short paragraphs for the blog and the newsletter.',
     'todo', 'medium', current_date + 5, v_user_id, 'a1', v_user_id),
    (v_project.id, 'Audit image sizes', null,
     'todo', 'low', null, null, 'a2', v_owner_id),
    (v_project.id, 'Collect customer quotes', null,
     'todo', 'none', null, v_priya, 'a3', v_priya),
    (v_project.id, 'Redesign pricing page', 'Three tiers, with the annual price shown first.',
     'in_progress', 'high', current_date + 3, v_alex, 'a0', v_alex),
    (v_project.id, 'Migrate blog posts', null,
     'in_progress', 'medium', current_date + 10, v_priya, 'a1', v_owner_id),
    (v_project.id, 'Write alt text for hero images', null,
     'in_progress', 'low', null, null, 'a2', v_user_id),
    (v_project.id, 'Set up analytics', 'Page views and the checkout funnel.',
     'done', 'none', current_date - 2, v_sam, 'a0', v_sam),
    (v_project.id, 'Choose a hosting provider', null,
     'done', 'low', null, v_alex, 'a1', v_owner_id);

  return v_project;
end;
$$;

-- Cleanup ------------------------------------------------------------------------------------

-- Deletes anonymous Users created more than p_max_age ago, and every Project they were a
-- Member of. A Project goes first: when the visitor chose Member, a persona owns it, so
-- deleting the visitor alone would leave it behind. Returns the number of Users deleted.
create function public.cleanup_demo_sessions(p_max_age interval default interval '24 hours')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from public.projects p
  where p.id in (
    select m.project_id
    from public.members m
    join auth.users u on u.id = m.user_id
    where u.is_anonymous and u.created_at < now() - p_max_age
  );

  delete from auth.users u
  where u.is_anonymous and u.created_at < now() - p_max_age;
  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$$;

revoke all on function
  public.is_demo_session(),
  public.demo_invite_hint(uuid),
  public.start_demo_session(public.project_role),
  public.cleanup_demo_sessions(interval)
from public, anon, authenticated;

grant execute on function
  public.is_demo_session(),
  public.demo_invite_hint(uuid),
  public.start_demo_session(public.project_role)
to authenticated;

-- Runs the cleanup every hour. pg_cron is a Supabase extension; on a hosted project it must be
-- enabled first (Database > Extensions). cron.schedule replaces a job of the same name.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('demo-cleanup', '0 * * * *', $$select public.cleanup_demo_sessions()$$);
