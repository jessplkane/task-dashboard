import type { ComponentProps, ReactNode } from 'react';
import {
  button,
  iconButton,
  spinner,
  type ButtonVariants,
  type IconButtonVariants,
} from './button.css';
import { cx } from './cx';

type ButtonProps = ComponentProps<'button'> &
  ButtonVariants & {
    /** Shows a spinner, disables the button and sets `aria-busy`. Use while a form submits. */
    loading?: boolean;
  };

export function Button({
  variant,
  size,
  loading = false,
  className,
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(button({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className={spinner} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label' | 'children'> &
  IconButtonVariants & {
    /** The accessible name. Required, because an icon has no text. */
    label: string;
    /** The icon. Mark decorative SVG `aria-hidden="true"`. */
    children: ReactNode;
  };

export function IconButton({
  label,
  variant,
  size,
  className,
  type = 'button',
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(iconButton({ variant, size }), className)}
      {...props}
    >
      {children}
    </button>
  );
}
