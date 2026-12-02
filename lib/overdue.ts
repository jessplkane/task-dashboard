import type { Status } from './data/types';

/**
 * Today's date in the viewer's local calendar, as `YYYY-MM-DD`. This is the same format as
 * a Deadline (a date only, with no time of day or timezone), so the two compare as strings.
 * `toISOString` would give the UTC date, which is the wrong day for part of every day.
 */
export function localDateString(now: Date): string {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Overdue: the Deadline is before `today` and the Task is not Done. `today` comes from the
 * viewer's browser (see `localDateString`); the server cannot know it.
 */
export function isOverdue(
  task: { deadline: string | null; status: Status },
  today: string,
): boolean {
  return task.status !== 'done' && task.deadline !== null && task.deadline < today;
}

export function countOverdue(
  tasks: ReadonlyArray<{ deadline: string | null; status: Status }>,
  today: string,
): number {
  return tasks.filter((task) => isOverdue(task, today)).length;
}
