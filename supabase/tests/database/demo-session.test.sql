-- Policy tests for the Demo Session: the seeded sandbox, persona-only Invite lookup and the cleanup.
--
-- Fixture, as the superuser (all UUIDs are written out so a failure names the User):
--   real   a signed-up User with an email, who is not in a Demo Session
--   dan    another signed-up User
--   va     anonymous visitor who chooses Owner
--   vb     anonymous visitor who chooses Member
--   s1     anonymous visitor two days old, who chose Owner
--   s2     anonymous visitor two days old, who chose Member
-- The four personas come from the migration.

begin;

create schema tests;
grant usage on schema tests to anon, authenticated;

create function tests.act_as(p_user_id uuid, p_anonymous boolean default false)
returns void
language plpgsql
as $$
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user_id, 'role', 'authenticated', 'is_anonymous', p_anonymous)::text,
    true
  );
  set local role authenticated;
end;
$$;

create function tests.act_as_anon()
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
end;
$$;

-- The test counts sandboxes, so it starts from none: a local database that has served Demo Sessions
-- (a Playwright run, say) holds some. This is undone with the rest of the transaction.
do $$ begin perform public.cleanup_demo_sessions(interval '-1 day'); end $$;

insert into auth.users (id, email, is_anonymous, created_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'real@example.com', false, now()),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'dan@example.com', false, now()),
  ('aaaaaaaa-0000-0000-0000-0000000000a1', null, true, now() - interval '1 hour'),
  ('aaaaaaaa-0000-0000-0000-0000000000b1', null, true, now() - interval '1 hour'),
  ('aaaaaaaa-0000-0000-0000-0000000000c1', null, true, now() - interval '2 days'),
  ('aaaaaaaa-0000-0000-0000-0000000000c2', null, true, now() - interval '2 days');

select plan(54);

-- Personas ------------------------------------------------------------------------------------

select is(
  (select count(*) from public.profiles where email like '%@demo.invalid'),
  4::bigint,
  'four personas have a Profile'
);
select is(
  (select count(*) from public.demo_personas where joins_sandbox),
  3::bigint,
  'three personas join every sandbox'
);

select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000a1', true);
select throws_ok(
  $$select count(*) from public.demo_personas$$,
  '42501', null, 'a visitor cannot read the persona table'
);
reset role;

-- Starting a sandbox as Owner -------------------------------------------------------------------

select tests.act_as('aaaaaaaa-0000-0000-0000-000000000001');
select throws_ok(
  $$select public.start_demo_session('owner')$$,
  '42501', null, 'a User who is not in a Demo Session cannot start a sandbox'
);
reset role;

select tests.act_as_anon();
select throws_ok(
  $$select public.start_demo_session('owner')$$,
  '42501', null, 'the anon role cannot start a sandbox'
);
reset role;

select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000a1', true);
select lives_ok($$select public.start_demo_session('owner')$$, 'a visitor can start a sandbox as Owner');
select throws_ok(
  $$select public.start_demo_session('member')$$,
  'TD003', null, 'a visitor cannot start a second sandbox'
);
reset role;

select is(
  (select count(*) from public.projects where owner_id = 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  1::bigint,
  'the Owner visitor owns the sandbox Project'
);
select is(
  (select count(*) from public.members m join public.projects p on p.id = m.project_id
   where p.owner_id = 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  4::bigint,
  'the sandbox has the visitor and three personas as Members'
);
select is(
  (select count(*) from public.members m join public.projects p on p.id = m.project_id
   where p.owner_id = 'aaaaaaaa-0000-0000-0000-0000000000a1' and m.role = 'owner'),
  1::bigint,
  'the sandbox has exactly one Owner'
);
select is(
  (select count(*) from public.members m join public.projects p on p.id = m.project_id
   where p.owner_id = 'aaaaaaaa-0000-0000-0000-0000000000a1'
     and m.user_id = 'dea00000-0000-4000-8000-000000000004'),
  0::bigint,
  'the fourth persona is not a Member'
);

create temp table sandbox_a as
  select t.* from public.tasks t join public.projects p on p.id = t.project_id
  where p.owner_id = 'aaaaaaaa-0000-0000-0000-0000000000a1';

select is((select count(distinct status) from sandbox_a), 3::bigint, 'the sandbox has Tasks in every Status');
select is((select count(distinct priority) from sandbox_a), 4::bigint, 'the sandbox has Tasks of every Priority');
select is(
  (select count(*) from sandbox_a where deadline < current_date and status <> 'done'),
  1::bigint,
  'the sandbox has exactly one Overdue Task'
);
select is(
  (select count(*) from sandbox_a where assignee_id = 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  1::bigint,
  'one Task is assigned to the visitor'
);
select is(
  (select count(*) from sandbox_a where created_by is null),
  0::bigint,
  'every seeded Task has a creator'
);
select is(
  (select count(*) from (select status, position from sandbox_a group by status, position having count(*) > 1) d),
  0::bigint,
  'seeded position keys are unique within a column'
);

-- Starting a sandbox as Member --------------------------------------------------------------------

select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000b1', true);
select lives_ok($$select public.start_demo_session('member')$$, 'a visitor can start a sandbox as Member');
reset role;

select is(
  (select count(*) from public.projects p
   join public.members m on m.project_id = p.id
   where m.user_id = 'aaaaaaaa-0000-0000-0000-0000000000b1'
     and m.role = 'member'
     and p.owner_id = 'dea00000-0000-4000-8000-000000000001'),
  1::bigint,
  'the Member visitor is a Member of a Project a persona owns'
);
select is(
  (select count(*) from public.members m
   where m.project_id = (select project_id from public.members where user_id = 'aaaaaaaa-0000-0000-0000-0000000000b1')),
  4::bigint,
  'the Member sandbox has the persona Owner, the visitor and two more personas'
);
select is(
  (select count(*) from public.tasks t
   where t.assignee_id = 'aaaaaaaa-0000-0000-0000-0000000000b1'),
  1::bigint,
  'one Task is assigned to the Member visitor'
);

-- Isolation ----------------------------------------------------------------------------------------

select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000a1', true);
select is((select count(*) from public.projects), 1::bigint, 'visitor A sees one Project');
select is((select count(*) from public.tasks), 9::bigint, 'visitor A sees only their own nine Tasks');
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-0000000000b1'),
  0::bigint,
  'visitor A cannot see visitor B''s Profile'
);
reset role;

select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000b1', true);
select is((select count(*) from public.projects), 1::bigint, 'visitor B sees one Project');
select is((select count(*) from public.tasks), 9::bigint, 'visitor B sees only their own nine Tasks');
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  0::bigint,
  'visitor B cannot see visitor A''s Profile'
);

-- A Member visitor cannot delete the Project or remove a Member -------------------------------------

select lives_ok(
  $$delete from public.projects where owner_id = 'dea00000-0000-4000-8000-000000000001'$$,
  'a hand-crafted Project delete by the Member visitor runs'
);
select lives_ok(
  $$delete from public.members where user_id = 'dea00000-0000-4000-8000-000000000002'$$,
  'a hand-crafted Member removal by the Member visitor runs'
);
reset role;

select is(
  (select count(*) from public.projects where owner_id = 'dea00000-0000-4000-8000-000000000001'),
  1::bigint,
  'the delete removed nothing'
);
select is(
  (select count(*) from public.members m
   where m.project_id = (select project_id from public.members where user_id = 'aaaaaaaa-0000-0000-0000-0000000000b1')),
  4::bigint,
  'the removal removed nothing'
);

-- Invite matches only the personas ------------------------------------------------------------------

select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000a1', true);

select is(
  public.demo_invite_hint((select id from public.projects)),
  'jordan@demo.invalid',
  'the hint names the persona who is not a Member'
);
select throws_ok(
  $$select public.invite_member((select id from public.projects), 'real@example.com')$$,
  'TD001', 'no such user', 'a Demo Session cannot find a real User by email'
);
select throws_ok(
  $$select public.invite_member((select id from public.projects), 'nobody@example.com')$$,
  'TD001', 'no such user', 'an unknown email gets the same error as a real User''s'
);
select throws_ok(
  $$select public.invite_member((select id from public.projects), 'sam@demo.invalid')$$,
  'TD002', null, 'a persona who is already a Member says already a Member'
);
select lives_ok(
  $$select public.invite_member((select id from public.projects), '  Jordan@Demo.Invalid ')$$,
  'a Demo Session can invite the outside persona, trimmed and case-insensitive'
);
select is(
  public.demo_invite_hint((select id from public.projects)),
  null,
  'the hint disappears once every persona is a Member'
);
reset role;

select is(
  (select count(*) from public.members m join public.projects p on p.id = m.project_id
   where p.owner_id = 'aaaaaaaa-0000-0000-0000-0000000000a1'),
  5::bigint,
  'the invited persona is now a Member'
);

-- Outside a Demo Session the lookup is unchanged and the hint is empty.
select tests.act_as('aaaaaaaa-0000-0000-0000-000000000001');
select is(
  public.demo_invite_hint((select id from public.projects where owner_id = 'aaaaaaaa-0000-0000-0000-0000000000a1')),
  null,
  'a User outside a Demo Session gets no hint'
);
select lives_ok(
  $$select public.create_project('Real project')$$,
  'a real User can still create a Project'
);
select lives_ok(
  $$select public.invite_member((select id from public.projects), 'dan@example.com')$$,
  'outside a Demo Session the lookup finds any User'
);
reset role;

-- Nobody but the schedule can run the cleanup -------------------------------------------------------

select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000a1', true);
select throws_ok($$select public.cleanup_demo_sessions()$$, '42501', null, 'a visitor cannot run the cleanup');
reset role;

select tests.act_as_anon();
select throws_ok($$select public.cleanup_demo_sessions()$$, '42501', null, 'the anon role cannot run the cleanup');
reset role;

-- Cleanup ----------------------------------------------------------------------------------------------

-- Two stale visitors, one of each role, started their sandboxes before they went stale.
select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000c1', true);
select public.start_demo_session('owner');
reset role;
select tests.act_as('aaaaaaaa-0000-0000-0000-0000000000c2', true);
select public.start_demo_session('member');
reset role;

select is(public.cleanup_demo_sessions(), 2, 'the cleanup deletes the two stale visitors');
select is(
  (select count(*) from auth.users where id in (
    'aaaaaaaa-0000-0000-0000-0000000000c1', 'aaaaaaaa-0000-0000-0000-0000000000c2')),
  0::bigint,
  'the stale visitors are gone'
);
select is(
  (select count(*) from public.members where user_id in (
    'aaaaaaaa-0000-0000-0000-0000000000c1', 'aaaaaaaa-0000-0000-0000-0000000000c2')),
  0::bigint,
  'the stale visitors'' memberships are gone'
);
select is(
  (select count(*) from public.projects where name = 'Website relaunch'),
  2::bigint,
  'both stale sandboxes are gone, including the one a persona owned'
);
select is(
  (select count(*) from public.tasks where title = 'Set up analytics'),
  2::bigint,
  'the stale sandboxes'' Tasks are gone'
);
select is(
  (select count(*) from public.profiles where email like '%@demo.invalid'),
  4::bigint,
  'the personas survive the cleanup'
);
select is(
  (select count(*) from public.profiles where email = 'real@example.com'),
  1::bigint,
  'a real User survives the cleanup'
);
select is(
  (select count(*) from public.projects where name = 'Real project'),
  1::bigint,
  'a real User''s Project survives the cleanup'
);

select is(public.cleanup_demo_sessions(interval '30 minutes'), 2, 'a shorter age deletes the hour-old visitors too');
select is(
  (select count(*) from public.projects where name = 'Website relaunch'),
  0::bigint,
  'no sandbox is left'
);
select is(
  (select count(*) from public.profiles where email like '%@demo.invalid' or email in ('real@example.com', 'dan@example.com')),
  6::bigint,
  'personas and the real Users still exist'
);

select * from finish();

rollback;
