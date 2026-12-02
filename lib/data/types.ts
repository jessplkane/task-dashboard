import type { Database } from '../supabase/database.types';

type Tables = Database['public']['Tables'];
type Enums = Database['public']['Enums'];

export type Profile = Tables['profiles']['Row'];
export type Project = Tables['projects']['Row'];
export type Member = Tables['members']['Row'];
export type Task = Tables['tasks']['Row'];

export type ProjectRole = Enums['project_role'];
export type Status = Enums['task_status'];
export type Priority = Enums['task_priority'];
