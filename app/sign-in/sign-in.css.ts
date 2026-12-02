import { style } from '@vanilla-extract/css';
import { vars } from '../theme.css';

export const main = style({
  maxWidth: 400,
  margin: '0 auto',
  padding: vars.space.md,
  display: 'grid',
  gap: vars.space.md,
});

export const button = style({
  padding: `${vars.space.sm} ${vars.space.md}`,
  border: `1px solid ${vars.color.accent}`,
  borderRadius: 6,
  background: vars.color.accent,
  color: vars.color.bg,
  font: 'inherit',
  cursor: 'pointer',
  ':focus-visible': { outline: `2px solid ${vars.color.accent}`, outlineOffset: 2 },
  ':disabled': {
    background: 'transparent',
    color: vars.color.fg,
    opacity: 0.6,
    cursor: 'not-allowed',
  },
});

export const error = style({ color: vars.color.fg, margin: 0 });
