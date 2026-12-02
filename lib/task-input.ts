import type { Priority, Status } from './data/types';
import { isUuid } from './is-uuid';
import { PRIORITY_VALUES, STATUS_VALUES } from './task-options';

// Mirrors the CHECK constraints on `tasks` (title 1 to 200 characters after trimming,
// description up to 5000), so a user gets a field message instead of a database error.
// Postgres counts code points, so this does too.
export const TASK_TITLE_MAX = 200;
export const TASK_DESCRIPTION_MAX = 5000;

export type TaskField = 'title' | 'description' | 'status' | 'priority' | 'deadline' | 'assigneeId';

export type TaskInput = {
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  /** `YYYY-MM-DD`, a calendar date with no time or timezone. */
  deadline: string | null;
  assigneeId: string | null;
};

export type TaskInputErrors = Partial<Record<TaskField, string>>;

export type ParsedTaskInput =
  { ok: true; value: TaskInput } | { ok: false; errors: TaskInputErrors };

const length = (text: string) => Array.from(text).length;
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Whether `value` is a real calendar date written `YYYY-MM-DD`: not `2026-02-30`. */
function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCFullYear(year); // Years 0 to 99 would otherwise map to 1900 to 1999.
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * Validates a Task's fields from form values. Text is trimmed. A blank description, Deadline or
 * Assignee becomes `null`, which is how the database stores "none". Whether the Assignee is a
 * Member of the Project is the database's to say (a foreign key), not checked here.
 */
export function parseTaskInput(values: Record<TaskField, unknown>): ParsedTaskInput {
  const errors: TaskInputErrors = {};

  const title = text(values.title);
  if (title === '') errors.title = 'Enter a title.';
  else if (length(title) > TASK_TITLE_MAX) {
    errors.title = `Use ${TASK_TITLE_MAX} characters or fewer.`;
  }

  const description = text(values.description);
  if (length(description) > TASK_DESCRIPTION_MAX) {
    errors.description = `Use ${TASK_DESCRIPTION_MAX} characters or fewer.`;
  }

  const status = text(values.status);
  if (!(STATUS_VALUES as string[]).includes(status)) errors.status = 'Choose a status.';

  const priority = text(values.priority);
  if (!(PRIORITY_VALUES as string[]).includes(priority)) errors.priority = 'Choose a priority.';

  const deadline = text(values.deadline);
  if (deadline !== '' && !isCalendarDate(deadline)) errors.deadline = 'Enter a valid date.';

  const assigneeId = text(values.assigneeId);
  if (assigneeId !== '' && !isUuid(assigneeId))
    errors.assigneeId = 'Choose a member from the list.';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title,
      description: description || null,
      status: status as Status,
      priority: priority as Priority,
      deadline: deadline || null,
      assigneeId: assigneeId || null,
    },
  };
}
