import type { ComponentProps } from 'react';
import { cx } from './cx';
import { Field, type FieldProps } from './field';
import * as styles from './field.css';

type TextareaProps = Omit<ComponentProps<'textarea'>, 'id'> & FieldProps & styles.ControlVariants;

export function Textarea({
  label,
  hint,
  error,
  size,
  rows = 4,
  className,
  ...props
}: TextareaProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(attributes) => (
        <textarea
          rows={rows}
          className={cx(styles.control({ size }), styles.textarea, className)}
          {...attributes}
          {...props}
        />
      )}
    </Field>
  );
}
