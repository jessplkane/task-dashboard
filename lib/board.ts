import type { Status } from './data/types';
import { keyBetween } from './ordering';
import { STATUSES } from './task-options';

// The Board's move logic, pure so it can be tested without a browser and replayed by
// `useOptimistic`. A Task is in the column its Status names, and its place in the column is its
// position key. A move is described by where it lands (a column and an index in that column once
// the Task is in it) and the key is worked out from the new neighbours with `keyBetween`, so a move
// writes one Task.

export type OrderedTask = { id: string; status: Status; position: string };

/** Position order, then id: two Tasks given the same key at once keep a stable order. */
export function compareTasks(a: OrderedTask, b: OrderedTask): number {
  if (a.position !== b.position) return a.position < b.position ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}

/** The Tasks in one column, in order. */
export function columnOf<T extends OrderedTask>(tasks: readonly T[], status: Status): T[] {
  return tasks.filter((task) => task.status === status).sort(compareTasks);
}

export type MoveAction = {
  type: 'move';
  taskId: string;
  toStatus: Status;
  /** The Task's index in the target column after it has moved, so 0 is the top. Clamped to the column. */
  toIndex: number;
};

/** Where a move puts a Task: the Status and position key to write. */
export type MovePlan = { taskId: string; status: Status; position: string };

/**
 * Works out the Status and key for a move, or null when the Task does not exist (it was deleted
 * under the mover). The key sorts between the Task's new neighbours. If those two share a key
 * (two Members appended at once), the Task goes after the pair rather than between them, since
 * no key sorts between equal keys.
 */
export function planMove(tasks: readonly OrderedTask[], action: MoveAction): MovePlan | null {
  if (!tasks.some((task) => task.id === action.taskId)) return null;

  const column = columnOf(tasks, action.toStatus).filter((task) => task.id !== action.taskId);
  const index = Math.min(Math.max(action.toIndex, 0), column.length);
  const before = column[index - 1]?.position ?? null;
  const after =
    column.slice(index).find((task) => before === null || task.position > before)?.position ?? null;

  return { taskId: action.taskId, status: action.toStatus, position: keyBetween(before, after) };
}

/**
 * The Board's reducer, for `useOptimistic`. It never changes its input, which is what makes a
 * rollback work: dropping a move leaves the base state exactly as it was, and `useOptimistic`
 * replays any moves still pending on top of whatever the server last sent.
 */
export function boardReducer<T extends OrderedTask>(tasks: T[], action: MoveAction): T[] {
  const plan = planMove(tasks, action);
  if (!plan) return tasks;
  return tasks.map((task) =>
    task.id === plan.taskId ? { ...task, status: plan.status, position: plan.position } : task,
  );
}

export type Place = { status: Status; /** Zero-based. */ index: number; count: number };

/** Where a Task is now: its column, index in it and the column's size. */
export function placeOf(tasks: readonly OrderedTask[], taskId: string): Place | null {
  const task = tasks.find((candidate) => candidate.id === taskId);
  if (!task) return null;
  const column = columnOf(tasks, task.status);
  return {
    status: task.status,
    index: column.findIndex((candidate) => candidate.id === taskId),
    count: column.length,
  };
}

const COLUMN_PREFIX = 'column:';

/** The id of a column's drop area, which is what lets a Task be dropped on an empty column. */
export function columnId(status: Status): string {
  return `${COLUMN_PREFIX}${status}`;
}

export function statusFromColumnId(id: string): Status | null {
  const value = id.startsWith(COLUMN_PREFIX) ? id.slice(COLUMN_PREFIX.length) : null;
  return STATUSES.find((status) => status.value === value)?.value ?? null;
}

/**
 * Where dropping `activeId` on `overId` puts it, or null if that is not a place on the Board.
 * `overId` is a Task or a column's drop area. `below` says the dragged card's centre is under the
 * centre of the Task it is over; it only matters when entering another column, since inside one
 * column the Task simply takes the index of the Task it is over.
 */
export function dropTarget(
  tasks: readonly OrderedTask[],
  activeId: string,
  overId: string,
  below: boolean,
): { status: Status; index: number } | null {
  const active = tasks.find((task) => task.id === activeId);
  if (!active) return null;

  const columnStatus = statusFromColumnId(overId);
  if (columnStatus) {
    const others = columnOf(tasks, columnStatus).filter((task) => task.id !== activeId);
    return { status: columnStatus, index: others.length };
  }

  const over = tasks.find((task) => task.id === overId);
  if (!over) return null;
  const overIndex = columnOf(tasks, over.status).findIndex((task) => task.id === overId);
  const entering = active.status !== over.status;
  return { status: over.status, index: entering && below ? overIndex + 1 : overIndex };
}

export function statusLabel(status: Status): string {
  return STATUSES.find((option) => option.value === status)?.label ?? status;
}

/** "In progress, position 2 of 3": a place in words, for the screen-reader announcements. */
export function describePlace(place: Place): string {
  return `${statusLabel(place.status)}, position ${place.index + 1} of ${place.count}`;
}

/**
 * Where a dragged card goes among the cards of a column, by position: the number of cards whose
 * vertical centre is above the dragged card's centre. `centres` are the column's other cards in
 * order, top to bottom. This is what a pointer drag uses, so a card lands where it is seen to be,
 * whatever the drop areas under it measure.
 */
export function insertionIndex(centres: readonly number[], y: number): number {
  return centres.filter((centre) => centre < y).length;
}

/**
 * The column nearest to a horizontal position: the index of the range that contains `x`, or of
 * the closest one when it is in a gap or beyond the ends. -1 when there are no columns.
 */
export function nearestColumn(ranges: ReadonlyArray<{ left: number; right: number }>, x: number) {
  let best = -1;
  let bestDistance = Infinity;
  ranges.forEach(({ left, right }, index) => {
    const distance = x < left ? left - x : x > right ? x - right : 0;
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}
