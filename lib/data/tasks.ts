import 'server-only';
import { keyAfter } from '../ordering';
import { createClient } from '../supabase/server';
import { taskFailureFromCode, type TaskFailure } from '../task-errors';
import type { TaskInput } from '../task-input';
import type { Status, Task } from './types';

/**
 * Every Task on a Project's Board in column order: by `position`, which is bytewise (the column is
 * `collate "C"`), then by id so two Tasks given the same key at once keep a stable order.
 */
export async function listTasks(projectId: string): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('project_id', projectId)
    .order('position')
    .order('id');
  if (error) throw new Error(`Could not list the Tasks: ${error.message}`);
  return data;
}

export type TaskResult = { ok: true; task: Task } | { ok: false; reason: TaskFailure };

/** A key after the last Task in a column, which is where a Task arriving in that column goes. */
async function bottomPosition(projectId: string, status: Status): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tasks')
    .select('position')
    .eq('project_id', projectId)
    .eq('status', status)
    .order('position', { ascending: false })
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not read the end of the column: ${error.message}`);
  return keyAfter(data?.position ?? null);
}

/** Creates a Task at the bottom of To do. The input's Status is ignored: a new Task is always To do. */
export async function createTask(projectId: string, input: TaskInput): Promise<TaskResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      project_id: projectId,
      title: input.title,
      description: input.description,
      status: 'todo',
      priority: input.priority,
      deadline: input.deadline,
      assignee_id: input.assigneeId,
      position: await bottomPosition(projectId, 'todo'),
    })
    .select()
    .single();
  if (!error) return { ok: true, task: data };

  const reason = taskFailureFromCode(error.code);
  if (reason) return { ok: false, reason };
  throw new Error(`Could not create the Task: ${error.message}`);
}

/**
 * Saves a Task's fields. Moving it to another Status puts it at the bottom of that column; the
 * order is left alone otherwise. `not-found` when RLS matched no row: no such Task in this Project, or
 * the caller is not a Member of it.
 */
export async function updateTask(
  projectId: string,
  taskId: string,
  input: TaskInput,
): Promise<TaskResult> {
  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from('tasks')
    .select('status')
    .eq('id', taskId)
    .eq('project_id', projectId)
    .maybeSingle();
  if (readError) throw new Error(`Could not read the Task: ${readError.message}`);
  if (!current) return { ok: false, reason: 'not-found' };

  const { data, error } = await supabase
    .from('tasks')
    .update({
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      deadline: input.deadline,
      assignee_id: input.assigneeId,
      ...(input.status === current.status
        ? {}
        : { position: await bottomPosition(projectId, input.status) }),
    })
    .eq('id', taskId)
    .eq('project_id', projectId)
    .select()
    .maybeSingle();
  if (error) {
    const reason = taskFailureFromCode(error.code);
    if (reason) return { ok: false, reason };
    throw new Error(`Could not save the Task: ${error.message}`);
  }
  return data ? { ok: true, task: data } : { ok: false, reason: 'not-found' };
}

/** Deletes a Task. False when RLS matched no row: no such Task in this Project, or the caller is not a Member. */
export async function deleteTask(projectId: string, taskId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('project_id', projectId)
    .select('id');
  if (error) throw new Error(`Could not delete the Task: ${error.message}`);
  return data.length > 0;
}

/**
 * Writes a move: the Task's Status and position key. The key comes from the browser (see
 * `planMove`), so the Server Action must have checked it. False when RLS matched no row: no such
 * Task in this Project, or the caller is not a Member.
 */
export async function moveTask(
  projectId: string,
  taskId: string,
  status: Status,
  position: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tasks')
    .update({ status, position })
    .eq('id', taskId)
    .eq('project_id', projectId)
    .select('id');
  if (error) throw new Error(`Could not move the Task: ${error.message}`);
  return data.length > 0;
}
