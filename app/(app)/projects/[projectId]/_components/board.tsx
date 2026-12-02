import type { ProjectMember } from '../../../../../lib/data/members';
import type { Task } from '../../../../../lib/data/types';
import { STATUSES } from '../../../../../lib/task-options';
import * as styles from './board.css';
import { RefreshOnFocus } from './refresh-on-focus';
import { TaskCard } from './task-card';
import { TaskFormDialog } from './task-form-dialog';

type Props = {
  projectId: string;
  /** In column order, as `listTasks` returns them. */
  tasks: Task[];
  members: ProjectMember[];
};

/**
 * The Project's Board: the three fixed columns (ADR 0001), each Task in the column its Status
 * names and in the order of its position key. The columns scroll sideways when they do not fit.
 */
export function Board({ projectId, tasks, members }: Props) {
  const assignees = members.map(({ user_id, display_name }) => ({
    userId: user_id,
    name: display_name,
  }));
  const names = new Map(assignees.map(({ userId, name }) => [userId, name]));

  return (
    <section aria-labelledby="board-heading" className={styles.board}>
      <RefreshOnFocus />
      <div className={styles.toolbar}>
        <h2 id="board-heading">Board</h2>
        <TaskFormDialog mode="create" projectId={projectId} members={assignees} />
      </div>
      <div className={styles.columns} role="region" aria-label="Board columns" tabIndex={0}>
        {STATUSES.map(({ value, label }) => {
          const columnTasks = tasks.filter((task) => task.status === value);
          return (
            <section
              key={value}
              aria-labelledby={`column-${value}`}
              className={styles.column}
              data-status={value}
            >
              <h3 id={`column-${value}`} className={styles.columnHeading}>
                {label} <span className={styles.count}>{columnTasks.length}</span>
              </h3>
              {columnTasks.length > 0 ? (
                <ul className={styles.taskList}>
                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      projectId={projectId}
                      task={task}
                      assigneeName={task.assignee_id ? (names.get(task.assignee_id) ?? null) : null}
                      members={assignees}
                    />
                  ))}
                </ul>
              ) : (
                <p className={styles.empty}>No tasks</p>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}
