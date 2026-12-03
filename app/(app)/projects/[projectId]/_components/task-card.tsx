'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Avatar } from '../../../../../components/ui/avatar';
import { Badge } from '../../../../../components/ui/badge';
import { cx } from '../../../../../components/ui/cx';
import { Menu } from '../../../../../components/ui/menu';
import type { Status, Task } from '../../../../../lib/data/types';
import { priorityLabel, STATUSES } from '../../../../../lib/task-options';
import * as styles from './board.css';
import { DeadlineLabel } from './deadline-label';
import { TaskFormDialog, type AssigneeOption } from './task-form-dialog';

type CardProps = {
  task: Task;
  /** The Assignee's display name, when the Task has one. */
  assigneeName: string | null;
};

/** What a card shows, without its controls, so the drag overlay can show the same. */
function CardDetails({ task, assigneeName }: CardProps) {
  return (
    <>
      {task.description ? <p className={styles.cardDescription}>{task.description}</p> : null}
      {task.priority !== 'none' || task.deadline || assigneeName ? (
        <div className={styles.cardMeta}>
          {assigneeName ? (
            <Avatar name={assigneeName} size="sm" title={`Assigned to ${assigneeName}`} />
          ) : null}
          {task.priority !== 'none' ? (
            <Badge tone={task.priority}>{priorityLabel(task.priority)} priority</Badge>
          ) : null}
          <DeadlineLabel task={task} />
        </div>
      ) : null}
    </>
  );
}

type Props = CardProps & {
  projectId: string;
  members: AssigneeOption[];
  /** Moves the Task to the bottom of another column: the "Move to…" menu. */
  onMove: (taskId: string, status: Status) => void;
};

/**
 * One Task on the Board. It can be dragged by its handle (pointer, touch or keyboard) and moved
 * with the "Move to…" menu, which is the always-available alternative to dragging and the way to
 * move a Task on a phone. The server renders the date; `DeadlineLabel` adds the Overdue style.
 */
export function TaskCard({ projectId, task, assigneeName, members, onMove }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cx(styles.card, isDragging && styles.cardDragging)}
      data-task-id={task.id}
    >
      <div className={styles.cardHeader}>
        <h4 className={styles.cardTitle}>{task.title}</h4>
        <button
          ref={setActivatorNodeRef}
          type="button"
          className={styles.handle}
          aria-label={`Drag ${task.title}`}
          data-drag-handle=""
          {...attributes}
          {...listeners}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            {[4, 8, 12].flatMap((y) =>
              [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.25" />),
            )}
          </svg>
        </button>
      </div>
      <CardDetails task={task} assigneeName={assigneeName} />
      <div className={styles.cardFooter}>
        <Menu
          label={`Move ${task.title} to`}
          triggerLabel={`Move to… ${task.title}`}
          size="sm"
          items={STATUSES.map(({ value, label }) => ({
            id: value,
            label,
            disabled: value === task.status,
            onSelect: () => onMove(task.id, value),
          }))}
        >
          Move to…
        </Menu>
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

/** The card that follows the pointer or keyboard while dragging. It has no controls. */
export function TaskCardOverlay({ task, assigneeName }: CardProps) {
  return (
    <div className={cx(styles.card, styles.cardOverlay)}>
      <h4 className={styles.cardTitle}>{task.title}</h4>
      <CardDetails task={task} assigneeName={assigneeName} />
    </div>
  );
}
