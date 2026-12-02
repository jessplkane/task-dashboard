'use client';

import type { Task } from '../../../lib/data/types';
import { countOverdue } from '../../../lib/overdue';
import { Badge } from '../../../components/ui/badge';
import { useLocalToday } from '../../../components/use-local-today';

/**
 * The Overdue count for a Project's open Tasks. The server renders the page without it,
 * because Overdue depends on the viewer's local date; this fills it in after hydration.
 */
export function OverdueCount({ tasks }: { tasks: Array<Pick<Task, 'deadline' | 'status'>> }) {
  const today = useLocalToday();
  if (today === null) return null;

  const count = countOverdue(tasks, today);
  return count > 0 ? <Badge tone="overdue">{count} overdue</Badge> : <span>0 overdue</span>;
}
