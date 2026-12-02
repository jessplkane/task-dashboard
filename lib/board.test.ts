import { describe, expect, test } from 'vitest';
import type { Status } from './data/types';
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
  statusFromColumnId,
  type OrderedTask,
} from './board';
import { keyAfter } from './ordering';

/** A Board from column contents, each in order, with keys made by appending as Task creation does. */
function board(columns: Partial<Record<Status, string[]>>): OrderedTask[] {
  const tasks: OrderedTask[] = [];
  for (const status of ['todo', 'in_progress', 'done'] as const) {
    let last: string | null = null;
    for (const id of columns[status] ?? []) {
      last = keyAfter(last);
      tasks.push({ id, status, position: last });
    }
  }
  return tasks;
}

const ids = (tasks: OrderedTask[], status: Status) => columnOf(tasks, status).map((t) => t.id);
const move = (taskId: string, toStatus: Status, toIndex: number) =>
  ({ type: 'move', taskId, toStatus, toIndex }) as const;

describe('boardReducer: within a column', () => {
  const start = board({ todo: ['a', 'b', 'c', 'd'] });

  test('moves a Task down', () => {
    expect(ids(boardReducer(start, move('a', 'todo', 2)), 'todo')).toEqual(['b', 'c', 'a', 'd']);
  });

  test('moves a Task up', () => {
    expect(ids(boardReducer(start, move('d', 'todo', 1)), 'todo')).toEqual(['a', 'd', 'b', 'c']);
  });

  test('moves a Task to the top and to the bottom', () => {
    expect(ids(boardReducer(start, move('c', 'todo', 0)), 'todo')).toEqual(['c', 'a', 'b', 'd']);
    expect(ids(boardReducer(start, move('b', 'todo', 3)), 'todo')).toEqual(['a', 'c', 'd', 'b']);
  });

  test('changes only the moved Task', () => {
    const next = boardReducer(start, move('a', 'todo', 2));
    for (const task of start.filter((t) => t.id !== 'a')) {
      expect(next.find((t) => t.id === task.id)).toEqual(task);
    }
  });

  test('clamps an index past either end', () => {
    expect(ids(boardReducer(start, move('a', 'todo', 99)), 'todo')).toEqual(['b', 'c', 'd', 'a']);
    expect(ids(boardReducer(start, move('d', 'todo', -5)), 'todo')).toEqual(['d', 'a', 'b', 'c']);
  });
});

describe('boardReducer: across columns', () => {
  const start = board({ todo: ['a', 'b'], in_progress: ['c', 'd'], done: ['e'] });

  test('moves a Task into the middle of another column', () => {
    const next = boardReducer(start, move('a', 'in_progress', 1));
    expect(ids(next, 'todo')).toEqual(['b']);
    expect(ids(next, 'in_progress')).toEqual(['c', 'a', 'd']);
    expect(next.find((t) => t.id === 'a')?.status).toBe('in_progress');
  });

  test('moves a Task to the top and to the bottom of another column', () => {
    expect(ids(boardReducer(start, move('b', 'done', 0)), 'done')).toEqual(['b', 'e']);
    expect(ids(boardReducer(start, move('b', 'done', 1)), 'done')).toEqual(['e', 'b']);
  });

  test('moves a Task into an empty column', () => {
    const only = board({ todo: ['a', 'b'] });
    const next = boardReducer(only, move('a', 'done', 0));
    expect(ids(next, 'done')).toEqual(['a']);
    expect(ids(next, 'todo')).toEqual(['b']);
  });

  test('empties the column it leaves', () => {
    const next = boardReducer(board({ todo: ['a'], done: ['b'] }), move('a', 'done', 1));
    expect(ids(next, 'todo')).toEqual([]);
    expect(ids(next, 'done')).toEqual(['b', 'a']);
  });
});

describe('boardReducer: rollback and replay', () => {
  test('does not change its input, so dropping a move restores the exact prior Board', () => {
    const base = board({ todo: ['a', 'b', 'c'], done: ['d'] });
    const snapshot = structuredClone(base);
    const optimistic = boardReducer(base, move('a', 'done', 0));

    expect(optimistic).not.toBe(base);
    expect(base).toEqual(snapshot);
    // The base is what `useOptimistic` falls back to when the Server Action fails.
    expect(ids(base, 'todo')).toEqual(['a', 'b', 'c']);
  });

  test('replays a pending move on a base that changed underneath it', () => {
    const base = board({ todo: ['a', 'b', 'c'] });
    // Another Member appended a Task and moved on while this move was pending.
    const last = base[2]!.position;
    const changed = [...base, { id: 'z', status: 'todo' as const, position: keyAfter(last) }];
    const next = boardReducer(changed, move('a', 'todo', 1));
    expect(ids(next, 'todo')).toEqual(['b', 'a', 'c', 'z']);
  });

  test('ignores a move of a Task that was deleted meanwhile', () => {
    const base = board({ todo: ['a', 'b'] });
    expect(boardReducer(base, move('gone', 'done', 0))).toBe(base);
  });

  test('keeps the order of a column over many moves', () => {
    // A model: the same moves done on a plain array.
    let tasks = board({ todo: ['a', 'b', 'c', 'd', 'e'], in_progress: ['f', 'g'], done: [] });
    const model: Record<Status, string[]> = {
      todo: ['a', 'b', 'c', 'd', 'e'],
      in_progress: ['f', 'g'],
      done: [],
    };
    const statuses: Status[] = ['todo', 'in_progress', 'done'];
    let seed = 7;
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };

    for (let i = 0; i < 300; i++) {
      const all = Object.values(model).flat();
      const id = all[random(all.length)]!;
      const toStatus = statuses[random(3)]!;
      const from = statuses.find((s) => model[s].includes(id))!;
      model[from].splice(model[from].indexOf(id), 1);
      const toIndex = random(model[toStatus].length + 1);
      model[toStatus].splice(toIndex, 0, id);
      tasks = boardReducer(tasks, move(id, toStatus, toIndex));
    }
    for (const status of statuses) expect(ids(tasks, status)).toEqual(model[status]);
  });

  test('puts a Task after two Tasks that share a key, since nothing sorts between them', () => {
    const tied: OrderedTask[] = [
      { id: 'a', status: 'todo', position: 'a0' },
      { id: 'b', status: 'todo', position: 'a0' },
      { id: 'c', status: 'in_progress', position: 'a0' },
    ];
    const next = boardReducer(tied, move('c', 'todo', 1));
    expect(ids(next, 'todo')).toEqual(['a', 'b', 'c']);
  });
});

describe('planMove', () => {
  test('gives the key to write, which sorts between the new neighbours', () => {
    const tasks = board({ todo: ['a', 'b', 'c'] });
    const plan = planMove(tasks, move('c', 'todo', 1))!;
    const [a, b] = [tasks[0]!, tasks[1]!];
    expect(plan.status).toBe('todo');
    expect(a.position < plan.position && plan.position < b.position).toBe(true);
  });

  test('is null for a Task that does not exist', () => {
    expect(planMove(board({ todo: ['a'] }), move('x', 'todo', 0))).toBeNull();
  });
});

describe('dropTarget', () => {
  const tasks = board({ todo: ['a', 'b', 'c'], in_progress: ['d', 'e'], done: [] });

  test('over a Task in the same column takes that Task’s index', () => {
    expect(dropTarget(tasks, 'a', 'c', true)).toEqual({ status: 'todo', index: 2 });
    expect(dropTarget(tasks, 'c', 'a', false)).toEqual({ status: 'todo', index: 0 });
  });

  test('entering another column goes before or after the Task it is over', () => {
    expect(dropTarget(tasks, 'a', 'e', false)).toEqual({ status: 'in_progress', index: 1 });
    expect(dropTarget(tasks, 'a', 'e', true)).toEqual({ status: 'in_progress', index: 2 });
  });

  test('over a column’s drop area goes to the bottom, which is how an empty column is reached', () => {
    expect(dropTarget(tasks, 'a', columnId('done'), false)).toEqual({ status: 'done', index: 0 });
    expect(dropTarget(tasks, 'a', columnId('in_progress'), false)).toEqual({
      status: 'in_progress',
      index: 2,
    });
    expect(dropTarget(tasks, 'a', columnId('todo'), false)).toEqual({ status: 'todo', index: 2 });
  });

  test('is null for something that is not on the Board', () => {
    expect(dropTarget(tasks, 'a', 'nowhere', false)).toBeNull();
    expect(dropTarget(tasks, 'ghost', 'b', false)).toBeNull();
  });
});

describe('places in words', () => {
  test('describes a Task’s place for a screen reader', () => {
    const tasks = board({ todo: ['a'], in_progress: ['b', 'c', 'd'] });
    expect(describePlace(placeOf(tasks, 'c')!)).toBe('In progress, position 2 of 3');
    expect(describePlace(placeOf(tasks, 'a')!)).toBe('To do, position 1 of 1');
  });

  test('column ids round-trip and reject anything else', () => {
    expect(statusFromColumnId(columnId('in_progress'))).toBe('in_progress');
    expect(statusFromColumnId('column:blocked')).toBeNull();
    expect(statusFromColumnId('4b2c')).toBeNull();
  });
});

describe('insertionIndex', () => {
  const centres = [50, 150, 250];

  test('counts the cards whose centre is above the dragged card', () => {
    expect(insertionIndex(centres, 10)).toBe(0);
    expect(insertionIndex(centres, 100)).toBe(1);
    expect(insertionIndex(centres, 200)).toBe(2);
    expect(insertionIndex(centres, 900)).toBe(3);
  });

  test('is 0 for an empty column', () => {
    expect(insertionIndex([], 400)).toBe(0);
  });

  test('a card exactly level with another goes before it', () => {
    expect(insertionIndex(centres, 150)).toBe(1);
  });
});

describe('nearestColumn', () => {
  const columns = [
    { left: 0, right: 100 },
    { left: 120, right: 220 },
    { left: 240, right: 340 },
  ];

  test('picks the column containing the position', () => {
    expect(nearestColumn(columns, 50)).toBe(0);
    expect(nearestColumn(columns, 180)).toBe(1);
  });

  test('picks the closer column in a gap and the end column beyond the ends', () => {
    expect(nearestColumn(columns, 108)).toBe(0);
    expect(nearestColumn(columns, 112)).toBe(1);
    expect(nearestColumn(columns, -500)).toBe(0);
    expect(nearestColumn(columns, 900)).toBe(2);
  });

  test('is -1 with no columns', () => {
    expect(nearestColumn([], 5)).toBe(-1);
  });
});
