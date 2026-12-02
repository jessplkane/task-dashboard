'use client';

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Over,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import { cx } from '../../../../../components/ui/cx';
import { useToast } from '../../../../../components/ui/toast';
import {
  boardReducer,
  columnId,
  columnOf,
  describePlace,
  dropTarget,
  insertionIndex,
  nearestColumn,
  placeOf,
  planMove,
  statusLabel,
  type MoveAction,
  type Place,
} from '../../../../../lib/board';
import type { Status, Task } from '../../../../../lib/data/types';
import { STATUSES } from '../../../../../lib/task-options';
import { moveTaskAction } from '../actions';
import * as styles from './board.css';
import { TaskCard, TaskCardOverlay } from './task-card';
import type { AssigneeOption } from './task-form-dialog';

type Props = {
  projectId: string;
  /** In column order, as the server sent them. */
  tasks: Task[];
  members: AssigneeOption[];
};

const INSTRUCTIONS =
  'To pick up a task, press space or enter. Then use the arrow keys to move it within or between columns. Press space or enter again to drop it, or escape to cancel.';

// Everything is announced through the Board's own live region (see `message`), from the same
// state the screen shows, so the words always match what happened.
const SILENT: Announcements = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
};

/** The sortable strategy that moves nothing: the preview reorders the cards itself. */
const noTransforms = () => null;

/** Whether the dragged card's centre is under the centre of the card it is over. */
function isBelow(active: Active, over: Over): boolean {
  const moved = active.rect.current.translated;
  if (!moved) return false;
  return moved.top + moved.height / 2 > over.rect.top + over.rect.height / 2;
}

/**
 * The interactive Board: the only client part of the page. Moves are optimistic. A drop, or a
 * choice from a card's "Move to…" menu, shows at once (`useOptimistic`) while the Server Action
 * saves it; if the action fails, React drops the optimistic move, which puts the Task back where
 * the server last had it, and an error Toast says so. Concurrent moves are last-write-wins.
 *
 * While a drag is in progress the Board shows a local preview with the card in its new place, and
 * only the drop is saved. A pointer drag places the card by where it is on screen (the centre of
 * the card against the centres of the others); a keyboard drag follows the drop area the keyboard
 * sensor moves it onto.
 */
export function BoardColumns({ projectId, tasks, members }: Props) {
  const toast = useToast();
  const [optimistic, applyOptimistic] = useOptimistic(tasks, boardReducer<Task>);
  const [preview, setPreview] = useState<Task[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  // Drag events arrive faster than React renders, so the drag reads the latest preview from here.
  const previewRef = useRef<Task[] | null>(null);
  const dragOrigin = useRef<Place | null>(null);
  // Where on the card the pointer took hold, so its position can be followed as the card moves.
  const grab = useRef<{ x: number; y: number } | null>(null);
  const startPointer = useRef<{ x: number; y: number } | null>(null);
  const refocus = useRef<{ id: string; control: 'handle' | 'menu' } | null>(null);

  const display = preview ?? optimistic;
  const names = new Map(members.map(({ userId, name }) => [userId, name]));
  const nameOf = (task: Task) => (task.assignee_id ? (names.get(task.assignee_id) ?? null) : null);
  const titleOf = (list: Task[], id: string) =>
    list.find((task) => task.id === id)?.title ?? 'Task';

  const sensors = useSensors(
    // Pointer events cover mouse, pen and touch. A touch drag can only start on the handle, so
    // the rest of the card and the column still scroll under a finger.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // A card that changes column is a new element, so keyboard focus is lost with the old one.
  useEffect(() => {
    const target = refocus.current;
    if (!target) return;
    const selector = target.control === 'handle' ? '[data-drag-handle]' : '[aria-haspopup="menu"]';
    const element = document.querySelector<HTMLElement>(
      `[data-task-id="${target.id}"] ${selector}`,
    );
    if (element) {
      element.focus();
      refocus.current = null;
    }
  });

  /** Applies a move now and saves it. The key is worked out from the Board the user is looking at. */
  function commit(move: MoveAction) {
    const plan = planMove(optimistic, move);
    if (!plan) return;
    startTransition(async () => {
      applyOptimistic(move);
      previewRef.current = null;
      setPreview(null);
      let failure: string | null = null;
      try {
        const result = await moveTaskAction(projectId, plan.taskId, plan.status, plan.position);
        if (!result.ok) failure = result.error ?? 'Could not move the task.';
      } catch (error) {
        console.error(error);
        failure = 'Could not move the task. Check your connection and try again.';
      }
      if (failure) toast.show({ message: failure, tone: 'error' });
    });
  }

  function moveToColumn(taskId: string, status: Status) {
    const task = optimistic.find((candidate) => candidate.id === taskId);
    if (!task || task.status === status) return;
    refocus.current = { id: taskId, control: 'menu' };
    setMessage(`Moved ${task.title} to ${statusLabel(status)}.`);
    commit({
      type: 'move',
      taskId,
      toStatus: status,
      toIndex: columnOf(optimistic, status).length,
    });
  }

  /** Puts the dragged card at `target` in the preview, and says so if that is a new place. */
  function previewAt(id: string, target: { status: Status; index: number }) {
    const current = previewRef.current ?? optimistic;
    const before = placeOf(current, id);
    if (before && before.status === target.status && before.index === target.index) return;
    const next = boardReducer(current, {
      type: 'move',
      taskId: id,
      toStatus: target.status,
      toIndex: target.index,
    });
    previewRef.current = next;
    setPreview(next);
    const after = placeOf(next, id);
    if (after) setMessage(`${titleOf(next, id)}: ${describePlace(after)}.`);
  }

  function onDragStart({ active, activatorEvent }: DragStartEvent) {
    const id = String(active.id);
    // The card's own rectangle is not measured yet, so only the pointer is noted here.
    startPointer.current =
      activatorEvent instanceof MouseEvent
        ? { x: activatorEvent.clientX, y: activatorEvent.clientY }
        : null;
    grab.current = null;
    previewRef.current = optimistic;
    setPreview(optimistic);
    setActiveId(id);
    dragOrigin.current = placeOf(optimistic, id);
    if (dragOrigin.current) {
      setMessage(`Picked up ${titleOf(optimistic, id)}. ${describePlace(dragOrigin.current)}.`);
    }
  }

  // A pointer drag: the column is the one nearest the pointer, and the card goes after the cards
  // in it whose centres are above the pointer. The pointer is where it took hold of the card,
  // carried along with the card, so scrolling during the drag is accounted for.
  function onDragMove({ active, activatorEvent }: DragMoveEvent) {
    if (activatorEvent instanceof KeyboardEvent) return;
    const rect = active.rect.current.translated;
    const sections = Array.from(
      root.current?.querySelectorAll<HTMLElement>('section[data-status]') ?? [],
    );
    if (!rect || sections.length === 0) return;
    if (!grab.current) {
      const initial = active.rect.current.initial;
      const start = startPointer.current;
      if (!initial || !start) return;
      grab.current = { x: start.x - initial.left, y: start.y - initial.top };
    }

    const pointerX = rect.left + grab.current.x;
    const pointerY = rect.top + grab.current.y;
    const column =
      sections[
        nearestColumn(
          sections.map((s) => s.getBoundingClientRect()),
          pointerX,
        )
      ];
    if (!column) return;
    const centres = Array.from(column.querySelectorAll<HTMLElement>('li[data-task-id]'))
      .filter((card) => card.dataset.taskId !== String(active.id))
      .map((card) => {
        const box = card.getBoundingClientRect();
        return box.top + box.height / 2;
      });
    previewAt(String(active.id), {
      status: column.dataset.status as Status,
      index: insertionIndex(centres, pointerY),
    });
  }

  // A keyboard drag: the sensor moves the card onto the next drop area, which is a card or an
  // empty column, and the card takes its place there.
  function onDragOver({ active, over, activatorEvent }: DragOverEvent) {
    if (!over || !(activatorEvent instanceof KeyboardEvent)) return;
    const current = previewRef.current ?? optimistic;
    const target = dropTarget(current, String(active.id), String(over.id), isBelow(active, over));
    if (target) previewAt(String(active.id), target);
  }

  function onDragEnd({ active, activatorEvent }: DragEndEvent) {
    const id = String(active.id);
    const current = previewRef.current ?? optimistic;
    const place = placeOf(current, id);
    const origin = dragOrigin.current;
    setActiveId(null);
    if (activatorEvent instanceof KeyboardEvent) refocus.current = { id, control: 'handle' };

    if (!place || (origin && place.status === origin.status && place.index === origin.index)) {
      previewRef.current = null;
      setPreview(null);
      if (place) setMessage(`Dropped ${titleOf(current, id)}. ${describePlace(place)}.`);
      return;
    }
    setMessage(`Dropped ${titleOf(current, id)}. ${describePlace(place)}.`);
    commit({ type: 'move', taskId: id, toStatus: place.status, toIndex: place.index });
  }

  function onDragCancel({ active }: { active: Active }) {
    const origin = dragOrigin.current;
    setMessage(
      `Cancelled. ${titleOf(previewRef.current ?? optimistic, String(active.id))} is back${origin ? ` in ${describePlace(origin)}` : ''}.`,
    );
    previewRef.current = null;
    setPreview(null);
    setActiveId(null);
  }

  const activeTask = activeId ? display.find((task) => task.id === activeId) : undefined;

  return (
    <DndContext
      id="board"
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{
        announcements: SILENT,
        screenReaderInstructions: { draggable: INSTRUCTIONS },
      }}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div
        ref={root}
        className={styles.columns}
        role="region"
        aria-label="Board columns"
        tabIndex={0}
      >
        {STATUSES.map(({ value, label }) => (
          <Column
            key={value}
            status={value}
            label={label}
            tasks={columnOf(display, value)}
            projectId={projectId}
            members={members}
            nameOf={nameOf}
            onMove={moveToColumn}
          />
        ))}
      </div>
      {/* No drop animation: the preview has already put the card where it lands, and the animation
          would hold the drag state for a quarter of a second, ignoring a quick second grab. */}
      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <TaskCardOverlay task={activeTask} assigneeName={nameOf(activeTask)} />
        ) : null}
      </DragOverlay>
      <p
        aria-live="assertive"
        aria-atomic="true"
        data-board-announcer=""
        className={styles.visuallyHidden}
      >
        {message}
      </p>
    </DndContext>
  );
}

type ColumnProps = {
  status: Status;
  label: string;
  tasks: Task[];
  projectId: string;
  members: AssigneeOption[];
  nameOf: (task: Task) => string | null;
  onMove: (taskId: string, status: Status) => void;
};

/** One column. An empty column is a drop area, which is how the keyboard reaches it. */
function Column({ status, label, tasks, projectId, members, nameOf, onMove }: ColumnProps) {
  // Only an empty column is a drop area of its own. A column with Tasks is reached through its
  // cards: a column-sized drop area would also be the keyboard's first stop for ArrowLeft and
  // ArrowUp (it starts left of and above every card), costing a keypress.
  const { setNodeRef, isOver } = useDroppable({
    id: columnId(status),
    disabled: tasks.length > 0,
  });

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={`column-${status}`}
      className={cx(styles.column, isOver && styles.columnOver)}
      data-status={status}
    >
      <h3 id={`column-${status}`} className={styles.columnHeading}>
        {label} <span className={styles.count}>{tasks.length}</span>
      </h3>
      <SortableContext items={tasks.map((task) => task.id)} strategy={noTransforms}>
        {tasks.length > 0 ? (
          <ul className={styles.taskList}>
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                projectId={projectId}
                task={task}
                assigneeName={nameOf(task)}
                members={members}
                onMove={onMove}
              />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No tasks</p>
        )}
      </SortableContext>
    </section>
  );
}
