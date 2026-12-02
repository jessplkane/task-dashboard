import 'server-only';
import { createClient } from '../supabase/server';
import type { ProjectInput } from '../project-input';
import { getUser } from './session';
import type { Project, Task } from './types';

/** A Project as the home screen lists it. */
export type ProjectSummary = Pick<Project, 'id' | 'name' | 'description' | 'created_at'> & {
  /**
   * The Tasks that are not Done, with only what Overdue needs. The open count is its length.
   * The Overdue count is worked out in the browser from these, because only the viewer's
   * browser knows today's local date.
   */
  openTasks: Array<Pick<Task, 'deadline' | 'status'>>;
};

/** A Project and the viewer's relationship to it. */
export type ProjectDetail = Project & { isOwner: boolean };

/** The Projects the signed-in User is a Member of, newest first. RLS hides every other. */
export async function listProjects(): Promise<ProjectSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('projects')
    .select('id, name, description, created_at, tasks(deadline, status)')
    .neq('tasks.status', 'done')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not list Projects: ${error.message}`);

  return data.map(({ tasks, ...project }) => ({ ...project, openTasks: tasks }));
}

/** One Project, or null when it does not exist or the User is not a Member. The two look the same. */
export async function getProject(id: string): Promise<ProjectDetail | null> {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from('projects').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`Could not read the Project: ${error.message}`);
  return data && { ...data, isOwner: data.owner_id === user.id };
}

/** Creates a Project through `create_project`, which also makes the caller its Owner and a Member. */
export async function createProject(input: ProjectInput): Promise<Project> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_project', {
    p_name: input.name,
    p_description: input.description ?? undefined,
  });
  if (error) throw new Error(`Could not create the Project: ${error.message}`);
  return data;
}

/** Renames or re-describes a Project. Null when RLS matched no row: not a Member, or no such Project. */
export async function updateProject(id: string, input: ProjectInput): Promise<Project | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('projects')
    .update({ name: input.name, description: input.description })
    .eq('id', id)
    .select()
    .maybeSingle();
  if (error) throw new Error(`Could not update the Project: ${error.message}`);
  return data;
}

/** Deletes a Project and, by cascade, its Members and Tasks. False when RLS matched no row: only the Owner may. */
export async function deleteProject(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('projects').delete().eq('id', id).select('id');
  if (error) throw new Error(`Could not delete the Project: ${error.message}`);
  return data.length > 0;
}
