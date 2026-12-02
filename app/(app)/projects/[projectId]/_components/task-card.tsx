import { Avatar } from '../../../../../components/ui/avatar';
import { Badge } from '../../../../../components/ui/badge';
import type { Task } from '../../../../../lib/data/types';
import { priorityLabel } from '../../../../../lib/task-options';
import * as styles from './board.css';
import { DeadlineLabel } from './deadline-label';
import { TaskFormDialog, type AssigneeOption } from './task-form-dialog';

type Props = {
  projectId: string;
  task: Task;
  /** The Assignee's display name, when the Task has one. */
  assigneeName: string | null;
  members: AssigneeOption[];
};

/**
 * One Task on the Board: title, Priority, Deadline, Assignee and an Edit control. The server
 * renders it all except the Overdue style, which `DeadlineLabel` adds in the browser.
 */
export function TaskCard({ projectId, task, assigneeName, members }: Props) {
  return (
    <li className={styles.card}>
      <h4 className={styles.cardTitle}>{task.title}</h4>
      {task.description ? <p className={styles.cardDescription}>{task.description}</p> : null}
      {task.priority !== 'none' || task.deadline ? (
        <div className={styles.cardMeta}>
          {task.priority !== 'none' ? (
            <Badge tone={task.priority}>{priorityLabel(task.priority)} priority</Badge>
          ) : null}
          <DeadlineLabel task={task} />
        </div>
      ) : null}
      <div className={styles.cardFooter}>
        {assigneeName ? (
          <Avatar name={assigneeName} size="sm" title={`Assigned to ${assigneeName}`} />
        ) : (
          <span />
        )}
        <TaskFormDialog
          mode="edit"
          projectId={projectId}
          members={members}
          task={{
            id: task.id,
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            deadline: task.deadline,
            assignee_id: task.assignee_id,
          }}
        />
      </div>
    </li>
  );
}
