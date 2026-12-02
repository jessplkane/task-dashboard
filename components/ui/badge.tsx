import type { ComponentProps } from 'react';
import { badge, type BadgeVariants } from './badge.css';
import { cx } from './cx';

type BadgeProps = ComponentProps<'span'> & BadgeVariants;

export function Badge({ tone, className, ...props }: BadgeProps) {
  return <span className={cx(badge({ tone }), className)} {...props} />;
}
