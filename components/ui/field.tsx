import { useId, type ReactNode } from 'react';
import * as styles from './field.css';

export type FieldProps = {
  /** Visible label. Every control has one, so it is required. */
  label: string;
  /** Help text under the control, linked with `aria-describedby`. */
  hint?: string;
  /** Validation message. Marks the control `aria-invalid` and is linked with `aria-describedby`. */
  error?: string;
};

type ControlAttributes = {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
};

/**
 * Label, control, hint and error as one unit, with the ids wired up. The control comes in
 * through a render prop that receives the attributes to spread on it.
 */
export function Field({
  label,
  hint,
  error,
  children,
}: FieldProps & { children: (attributes: ControlAttributes) => ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children({
        id,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.errorMessage}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
