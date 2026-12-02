// Names the database errors a Task write can raise, so the data layer returns a reason and
// the Server Action can pick the words. Anything else is a real failure and is thrown.

export type TaskFailure =
  /** The Assignee is not a Member of the Task's Project (`tasks_assignee_is_member`). */
  | 'assignee-not-member'
  /** Row-level security refused the write: the caller is not a Member of the Project. */
  | 'not-a-member'
  /** No such Task in this Project, or the caller cannot see it. The two look the same. */
  | 'not-found';

/** SQLSTATE 23503 is a foreign key violation; 42501 is "insufficient privilege", which RLS raises on insert. */
export function taskFailureFromCode(code: string | undefined): TaskFailure | null {
  switch (code) {
    case '23503':
      return 'assignee-not-member';
    case '42501':
      return 'not-a-member';
    default:
      return null;
  }
}
