import type { Status } from './data/types';
import { isOverdue } from './overdue';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * A Deadline (`YYYY-MM-DD`) as "2 Dec 2026". Built from the string's parts, with no `Date`,
 * so the server and the browser print the same text in every timezone and locale.
 */
export function formatDeadline(deadline: string): string {
  const [year, month, day] = deadline.split('-');
  const monthName = MONTHS[Number(month) - 1];
  if (!year || !monthName || !day) return deadline;
  return `${Number(day)} ${monthName} ${year}`;
}

export type DeadlineDisplay = { text: string; overdue: boolean };

/**
 * What a Task card shows for its Deadline, or null when it has none. `today` is the viewer's
 * local date, or null while it is not known yet (on the server and during hydration); the
 * text is then the same and the Overdue style is simply not applied.
 */
export function deadlineDisplay(
  task: { deadline: string | null; status: Status },
  today: string | null,
): DeadlineDisplay | null {
  if (task.deadline === null) return null;
  return {
    text: formatDeadline(task.deadline),
    overdue: today !== null && isOverdue(task, today),
  };
}
