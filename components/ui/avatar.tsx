import type { ComponentProps } from 'react';
import { avatarTone, initials, type AvatarTone } from '../../lib/avatar';
import { avatar, type AvatarVariants } from './avatar.css';
import { cx } from './cx';

type AvatarProps = Omit<ComponentProps<'span'>, 'children'> &
  Pick<AvatarVariants, 'size'> & {
    /** The User's display name. Sets the initials and, unless `tone` is given, the colour. */
    name: string;
    tone?: AvatarTone;
    /** Hide from assistive technology when the name is already next to the avatar. */
    decorative?: boolean;
  };

export function Avatar({ name, tone, size, decorative = false, className, ...props }: AvatarProps) {
  return (
    <span
      className={cx(avatar({ size, tone: tone ?? avatarTone(name) }), className)}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
      {...props}
    >
      {initials(name)}
    </span>
  );
}
