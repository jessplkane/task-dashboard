import { keyframes, style } from '@vanilla-extract/css';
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

const spin = keyframes({ to: { transform: 'rotate(360deg)' } });

export const spinner = style({
  display: 'inline-block',
  width: '1em',
  height: '1em',
  marginRight: vars.space.sm,
  border: '2px solid currentColor',
  borderRightColor: 'transparent',
  borderRadius: '50%',
  verticalAlign: '-0.125em',
  animation: `${spin} 0.8s linear infinite`,
  '@media': { '(prefers-reduced-motion: reduce)': { animation: 'none' } },
});
