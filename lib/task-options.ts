import type { Priority, Status } from './data/types';

/** The Board's fixed columns, left to right (ADR 0001). The column is the Status. */
export const STATUSES: ReadonlyArray<{ value: Status; label: string }> = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

export const PRIORITIES: ReadonlyArray<{ value: Priority; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const STATUS_VALUES = STATUSES.map((status) => status.value);
export const PRIORITY_VALUES = PRIORITIES.map((priority) => priority.value);

export function priorityLabel(priority: Priority): string {
  return PRIORITIES.find((option) => option.value === priority)?.label ?? priority;
}
