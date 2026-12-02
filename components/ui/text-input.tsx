import type { ComponentProps } from 'react';
import { cx } from './cx';
import { Field, type FieldProps } from './field';
import * as styles from './field.css';

type TextInputProps = Omit<ComponentProps<'input'>, 'size' | 'id'> &
  FieldProps &
  styles.ControlVariants;

export function TextInput({ label, hint, error, size, className, ...props }: TextInputProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(attributes) => (
        <input className={cx(styles.control({ size }), className)} {...attributes} {...props} />
      )}
    </Field>
  );
}
