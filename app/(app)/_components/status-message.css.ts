import { style } from '@vanilla-extract/css';
import { vars } from '../../../components/ui/theme.css';

/** Loading, error and not-found screens share one centred, spaced layout. */
export const message = style({
  display: 'grid',
  justifyItems: 'start',
  gap: vars.space.md,
});

export const muted = style({ color: vars.color.fgMuted });
