import type { ProjectMember } from '../../../../../lib/data/members';
import type { Task } from '../../../../../lib/data/types';
import * as styles from './board.css';
import { BoardColumns } from './board-columns';
import { RefreshOnFocus } from './refresh-on-focus';
import { TaskFormDialog } from './task-form-dialog';

type Props = {
  projectId: string;
  /** In column order, as `listTasks` returns them. */
  tasks: Task[];
  members: ProjectMember[];
};

/**
 * The Project's Board: the heading, the New task control and the columns. Only the columns are
 * interactive (drag-and-drop and optimistic moves); the rest stays on the server. The three
 * columns are fixed (ADR 0001) and scroll sideways when they do not fit.
 */
export function Board({ projectId, tasks, members }: Props) {
  const assignees = members.map(({ user_id, display_name }) => ({
    userId: user_id,
    name: display_name,
  }));

  return (
    <section aria-labelledby="board-heading" className={styles.board}>
      <RefreshOnFocus />
      <div className={styles.toolbar}>
        <h2 id="board-heading">Board</h2>
        <TaskFormDialog mode="create" projectId={projectId} members={assignees} />
      </div>
      <BoardColumns projectId={projectId} tasks={tasks} members={assignees} />
    </section>
  );
}
