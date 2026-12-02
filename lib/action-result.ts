/**
 * What a form Server Action returns to `useActionState`. On success a Server Action that
 * navigates away redirects instead of returning, so `ok: true` means "done, stay here".
 *
 * On failure `values` echoes the submitted fields, because React resets an uncontrolled
 * form when its action finishes and the user would otherwise lose what they typed.
 */
export type FormResult<Field extends string> =
  | { ok: true }
  | {
      ok: false;
      /** A problem with the request as a whole, shown above the actions. */
      error?: string;
      fieldErrors?: Partial<Record<Field, string>>;
      values?: Partial<Record<Field, string>>;
    };

/** `useActionState` starts from `null`: nothing has been submitted yet. */
export type FormState<Field extends string> = FormResult<Field> | null;
