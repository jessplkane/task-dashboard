-- Tasks. The Status enum is the fixed Board columns (ADR 0001).

create type public.task_status as enum ('todo', 'in_progress', 'done');
create type public.task_priority as enum ('none', 'low', 'medium', 'high');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'none',
  deadline date,
  assignee_id uuid,
  -- Fractional-indexing key. Keys sort correctly only bytewise, so "C" is required.
  position text collate "C" not null,
  -- A removed User's Tasks stay; the creator just becomes unknown.
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint tasks_title_length check (char_length(btrim(title)) between 1 and 200),
  constraint tasks_description_length check (char_length(description) <= 5000),
  constraint tasks_position_not_blank check (position <> ''),
  -- The Assignee must be a Member of this Task's Project. Removing the Member
  -- unassigns the Task and leaves project_id alone. A null assignee_id is not checked.
  constraint tasks_assignee_is_member
    foreign key (project_id, assignee_id)
    references public.members (project_id, user_id)
    on delete set null (assignee_id)
);

create index tasks_board_idx on public.tasks (project_id, status, position);
create index tasks_assignee_idx on public.tasks (project_id, assignee_id);

alter table public.tasks enable row level security;

revoke all on public.tasks from anon, authenticated;

-- project_id and created_by are fixed once set, so a Task cannot be moved to another Project.
grant select, delete on public.tasks to authenticated;
grant insert (project_id, title, description, status, priority, deadline, assignee_id, position, created_by)
  on public.tasks to authenticated;
grant update (title, description, status, priority, deadline, assignee_id, position)
  on public.tasks to authenticated;

create policy tasks_select on public.tasks
  for select to authenticated
  using (public.is_member(project_id));

create policy tasks_insert on public.tasks
  for insert to authenticated
  with check (public.is_member(project_id) and created_by = (select auth.uid()));

create policy tasks_update on public.tasks
  for update to authenticated
  using (public.is_member(project_id))
  with check (public.is_member(project_id));

create policy tasks_delete on public.tasks
  for delete to authenticated
  using (public.is_member(project_id));
