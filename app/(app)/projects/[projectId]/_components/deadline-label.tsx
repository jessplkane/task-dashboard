'use client';

import { Badge } from '../../../../../components/ui/badge';
import { useLocalToday } from '../../../../../components/use-local-today';
import type { Task } from '../../../../../lib/data/types';
import { deadlineDisplay } from '../../../../../lib/deadline';
import * as styles from './board.css';

/**
 * A Task's Deadline. The server renders the date; Overdue depends on the viewer's local date, so
 * the "Overdue" badge appears after hydration (see `useLocalToday`).
 */
export function DeadlineLabel({ task }: { task: Pick<Task, 'deadline' | 'status'> }) {
  const today = useLocalToday();
  const display = deadlineDisplay(task, today);
  if (!display || !task.deadline) return null;

  return (
    <span className={styles.deadline}>
      <span>
        Due <time dateTime={task.deadline}>{display.text}</time>
      </span>
      {display.overdue ? <Badge tone="overdue">Overdue</Badge> : null}
    </span>
  );
}
