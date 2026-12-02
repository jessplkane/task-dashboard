import type { ComponentProps } from 'react';
import { cx } from './cx';
import { Field, type FieldProps } from './field';
import * as styles from './field.css';

type SelectProps = Omit<ComponentProps<'select'>, 'size' | 'id'> &
  FieldProps &
  styles.ControlVariants;

/** A native `<select>`: the browser supplies the popup, keyboard handling and mobile picker. */
export function Select({ label, hint, error, size, className, children, ...props }: SelectProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(attributes) => (
        <span className={styles.selectWrap}>
          <select
            className={cx(styles.control({ size }), styles.select, className)}
            {...attributes}
            {...props}
          >
            {children}
          </select>
          <span className={styles.chevron} aria-hidden="true" />
        </span>
      )}
    </Field>
  );
}
