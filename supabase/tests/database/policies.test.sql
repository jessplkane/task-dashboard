-- Policy tests for the authorization boundary (ADR 0002).
--
-- Fixture, as the superuser:
--   alice  Owner of Alpha, Member of nothing else
--   bob    Member of Alpha
--   carol  Owner of Beta
--   dan    belongs to no Project (the non-Member)
--   erin   belongs to no Project (the Invite target)
--   guest  has no email, like an anonymous sign-in

begin;

create schema tests;
grant usage on schema tests to anon, authenticated;

create function tests.act_as(p_user_id uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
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

insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alice@example.com', '{"full_name": "Alice A"}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bob@example.com', '{}'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', ' Carol@Example.COM ', '{}'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'dan@example.com', '{}'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'erin@example.com', '{}'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', null, '{}');

insert into public.projects (id, name, owner_id) values
  ('11111111-1111-1111-1111-111111111111', 'Alpha', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  ('22222222-2222-2222-2222-222222222222', 'Beta', 'cccccccc-cccc-cccc-cccc-cccccccccccc');

insert into public.members (project_id, user_id, role) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner'),
  ('11111111-1111-1111-1111-111111111111', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'member'),
  ('22222222-2222-2222-2222-222222222222', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'owner');

-- T1 is Alice's and assigned to Bob. T2 is Bob's and unassigned. T3 is in Beta.
insert into public.tasks (id, project_id, title, assignee_id, created_by, position) values
  ('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Alice task',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a0'),
  ('a2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Bob task',
   null, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'a1'),
  ('a3333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Carol task',
   null, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'a0');

select plan(66);

-- Profiles are created by the sign-up trigger -------------------------------

select is(
  (select email from public.profiles where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
  'carol@example.com',
  'profile email is stored trimmed and lowercased'
);
select is(
  (select display_name from public.profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Alice A',
  'display name comes from the provider name when there is one'
);
select is(
  (select display_name from public.profiles where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'bob',
  'display name falls back to the local part of the email'
);
select is(
  (select display_name from public.profiles where id = 'ffffffff-ffff-ffff-ffff-ffffffffffff'),
  'Guest',
  'a user with no email still gets a profile'
);

-- Task order keys sort bytewise -----------------------------------------------

insert into public.tasks (project_id, title, created_by, position) values
  ('22222222-2222-2222-2222-222222222222', 'order 1', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'a0'),
  ('22222222-2222-2222-2222-222222222222', 'order 2', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'B0'),
  ('22222222-2222-2222-2222-222222222222', 'order 3', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Zz');

select is(
  (select array_agg(position order by position) from public.tasks
    where project_id = '22222222-2222-2222-2222-222222222222' and title like 'order %'),
  array['B0', 'Zz', 'a0']::text[],
  'position keys sort bytewise, not by locale'
);

-- A non-Member sees and changes nothing -----------------------------------------

select tests.act_as('dddddddd-dddd-dddd-dddd-dddddddddddd');

select is_empty('select id from public.projects', 'non-Member reads no Projects');
select is_empty('select 1 from public.members', 'non-Member reads no Members');
select is_empty('select id from public.tasks', 'non-Member reads no Tasks');
select is(
  (select count(*) from public.profiles), 1::bigint,
  'non-Member reads only their own profile'
);
select lives_ok(
  $$update public.projects set name = 'Hacked' where id = '11111111-1111-1111-1111-111111111111'$$,
  'non-Member update of a Project is a no-op'
);
select lives_ok(
  $$delete from public.projects where id = '11111111-1111-1111-1111-111111111111'$$,
  'non-Member delete of a Project is a no-op'
);
select lives_ok(
  $$update public.tasks set title = 'Hacked' where project_id = '11111111-1111-1111-1111-111111111111'$$,
  'non-Member update of Tasks is a no-op'
);
select lives_ok(
  $$delete from public.tasks where project_id = '11111111-1111-1111-1111-111111111111'$$,
  'non-Member delete of Tasks is a no-op'
);
select lives_ok(
  $$delete from public.members where project_id = '11111111-1111-1111-1111-111111111111'$$,
  'non-Member delete of Members is a no-op'
);
select throws_ok(
  $$insert into public.tasks (project_id, title, position)
    values ('11111111-1111-1111-1111-111111111111', 'Sneaky', 'z0')$$,
  '42501', null, 'non-Member cannot create a Task'
);
select throws_ok(
  $$insert into public.members (project_id, user_id) values ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-dddddddddddd')$$,
  '42501', null, 'nobody can add themselves as a Member'
);
select throws_ok(
  $$select public.invite_member('11111111-1111-1111-1111-111111111111', 'erin@example.com')$$,
  '42501', null, 'non-Member cannot invite'
);

reset role;

select is(
  (select name from public.projects where id = '11111111-1111-1111-1111-111111111111'),
  'Alpha',
  'the Project is unchanged after the non-Member attempts'
);
select is(
  (select count(*) from public.tasks where project_id = '11111111-1111-1111-1111-111111111111' and title in ('Alice task', 'Bob task')),
  2::bigint,
  'the Tasks are unchanged after the non-Member attempts'
);
select is(
  (select count(*) from public.members where project_id = '11111111-1111-1111-1111-111111111111'),
  2::bigint,
  'the Members are unchanged after the non-Member attempts'
);

-- Anonymous (signed-out) requests ------------------------------------------------

select tests.act_as_anon();

select throws_ok('select id from public.projects', '42501', null, 'signed-out requests cannot read Projects');
select throws_ok('select id from public.profiles', '42501', null, 'signed-out requests cannot read profiles');
select throws_ok($$select public.create_project('Nope')$$, '42501', null, 'signed-out requests cannot create a Project');

reset role;

-- Creating a Project ---------------------------------------------------------------

select tests.act_as('dddddddd-dddd-dddd-dddd-dddddddddddd');

select lives_ok(
  $$select public.create_project('  Gamma  ', 'About Gamma')$$,
  'a User can create a Project'
);
select is((select name from public.projects), 'Gamma', 'the Project name is trimmed');
select is(
  (select owner_id from public.projects),
  'dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid,
  'the creator is the Owner'
);
select results_eq(
  'select user_id, role from public.members',
  $$values ('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid, 'owner'::public.project_role)$$,
  'the creator is also a Member, with the Owner role, and the only one'
);
select throws_ok(
  $$select public.create_project('   ')$$,
  '23514', null, 'a blank Project name is rejected'
);

reset role;

select throws_ok(
  $$insert into public.members (project_id, user_id, role)
    values ('11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'owner')$$,
  '23505', null, 'a Project cannot have a second Owner'
);

-- Profiles of strangers are unreadable -------------------------------------------

select tests.act_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');

select is(
  (select array_agg(id order by id) from public.profiles),
  array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb']::uuid[],
  'a Member reads their own profile and those of people they share a Project with, and no one else'
);

-- A Member -----------------------------------------------------------------------

select is((select count(*) from public.projects), 1::bigint, 'Member reads their Project and no other');
select is((select count(*) from public.members), 2::bigint, 'Member reads the Project''s Members');
select is((select count(*) from public.tasks), 2::bigint, 'Member reads the Project''s Tasks');

select lives_ok(
  $$update public.projects set name = 'Alpha renamed', description = 'New text'
    where id = '11111111-1111-1111-1111-111111111111'$$,
  'Member can edit the Project name and description'
);
select is(
  (select name from public.projects where id = '11111111-1111-1111-1111-111111111111'),
  'Alpha renamed',
  'the rename took effect'
);
select throws_ok(
  $$update public.projects set owner_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'the Project''s Owner cannot be changed'
);

select lives_ok(
  $$delete from public.projects where id = '11111111-1111-1111-1111-111111111111'$$,
  'Member delete of the Project is a no-op'
);
select is((select count(*) from public.projects), 1::bigint, 'Member cannot delete the Project');

select lives_ok(
  $$delete from public.members where project_id = '11111111-1111-1111-1111-111111111111'$$,
  'Member delete of Members is a no-op'
);
select is((select count(*) from public.members), 2::bigint, 'Member cannot remove a Member, themselves included');

select lives_ok(
  $$insert into public.tasks (project_id, title, position)
    values ('11111111-1111-1111-1111-111111111111', 'Created by Bob', 'a2')$$,
  'Member can create a Task'
);
select is(
  (select created_by from public.tasks where title = 'Created by Bob'),
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid,
  'the Task records its creator'
);
select throws_ok(
  $$insert into public.tasks (project_id, title, position, created_by)
    values ('11111111-1111-1111-1111-111111111111', 'Forged', 'a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$,
  '42501', null, 'a Task cannot be created in someone else''s name'
);
select lives_ok(
  $$update public.tasks set title = 'Edited by Bob', status = 'done', priority = 'high'
    where id = 'a1111111-1111-1111-1111-111111111111'$$,
  'Member can edit a Task another Member created'
);
select is(
  (select title from public.tasks where id = 'a1111111-1111-1111-1111-111111111111'),
  'Edited by Bob',
  'the edit took effect'
);
select throws_ok(
  $$update public.tasks set project_id = '22222222-2222-2222-2222-222222222222'
    where id = 'a1111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'a Task cannot be moved to another Project'
);

-- The assignee must be a Member of the Task's Project ----------------------------

select throws_ok(
  $$update public.tasks set assignee_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
    where id = 'a2222222-2222-2222-2222-222222222222'$$,
  '23503', null, 'assigning a non-Member is rejected'
);
select throws_ok(
  $$insert into public.tasks (project_id, title, position, assignee_id)
    values ('11111111-1111-1111-1111-111111111111', 'Bad assignee', 'a4', 'cccccccc-cccc-cccc-cccc-cccccccccccc')$$,
  '23503', null, 'creating a Task assigned to a non-Member is rejected'
);
select lives_ok(
  $$update public.tasks set assignee_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    where id = 'a2222222-2222-2222-2222-222222222222'$$,
  'assigning a Member is accepted'
);

-- A Member can invite ------------------------------------------------------------

select lives_ok(
  $$select public.invite_member('11111111-1111-1111-1111-111111111111', '  ERIN@Example.com ')$$,
  'Member can invite by email, trimmed and case-insensitive'
);
select is((select count(*) from public.members), 3::bigint, 'the invited User is now a Member');

select throws_ok(
  $$select public.invite_member('11111111-1111-1111-1111-111111111111', 'dan@example.co')$$,
  'TD001', null, 'invite matches only an exact email'
);
select throws_ok(
  $$select public.invite_member('11111111-1111-1111-1111-111111111111', 'nobody@example.com')$$,
  'TD001', null, 'invite of an unknown email says no such user'
);
select throws_ok(
  $$select public.invite_member('11111111-1111-1111-1111-111111111111', '')$$,
  'TD001', null, 'invite of a blank email says no such user'
);
select throws_ok(
  $$select public.invite_member('11111111-1111-1111-1111-111111111111', 'alice@example.com')$$,
  'TD002', null, 'invite of an existing Member says already a Member'
);

-- The Owner ----------------------------------------------------------------------

select tests.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

select lives_ok(
  $$delete from public.members where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'the Owner removing themselves is a no-op'
);
select is(
  (select count(*) from public.members where role = 'owner'), 1::bigint,
  'the Owner row cannot be removed'
);
select throws_ok(
  $$update public.members set role = 'member' where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  '42501', null, 'the Owner row cannot be changed'
);

select lives_ok(
  $$delete from public.members where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  'the Owner can remove a Member'
);
select is(
  (select assignee_id from public.tasks where id = 'a1111111-1111-1111-1111-111111111111'),
  null::uuid,
  'removing a Member unassigns their Tasks'
);
select is(
  (select count(*) from public.tasks where created_by = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  2::bigint,
  'removing a Member keeps the Tasks they created'
);

select tests.act_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
select is_empty('select id from public.projects', 'the removed Member loses access immediately');

select tests.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select lives_ok(
  $$delete from public.projects where id = '11111111-1111-1111-1111-111111111111'$$,
  'the Owner can delete the Project'
);

reset role;

select is(
  (select count(*) from public.projects where id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'the Project is gone'
);
select is(
  (select (select count(*) from public.members where project_id = '11111111-1111-1111-1111-111111111111')
        + (select count(*) from public.tasks where project_id = '11111111-1111-1111-1111-111111111111')),
  0::bigint,
  'deleting a Project deletes its Members and Tasks'
);
select is(
  (select count(*) from public.tasks where project_id = '22222222-2222-2222-2222-222222222222'),
  4::bigint,
  'other Projects are untouched'
);

select * from finish();

rollback;
