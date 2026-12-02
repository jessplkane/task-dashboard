import { style } from '@vanilla-extract/css';
import { vars } from './theme.css';

/**
 * The menu is a `popover` in the top layer, so no ancestor's `overflow` or stacking context
 * can clip it. The UA centres a popover; `Menu` sets `top` and `left` from the trigger and
 * keeps it hidden until it has.
 */
export const menu = style({
  position: 'fixed',
  inset: 'auto',
  margin: 0,
  minWidth: '10rem',
  maxWidth: 'calc(100vw - 1rem)',
  maxHeight: 'calc(100dvh - 1rem)',
  overflowY: 'auto',
  padding: vars.space.xs,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  backgroundColor: vars.color.surface,
  color: vars.color.fg,
  boxShadow: vars.shadow.md,
  visibility: 'hidden',
});

export const item = style({
  display: 'flex',
  alignItems: 'center',
  width: '100%',
  minHeight: vars.size.controlMd,
  padding: `0 ${vars.space.md}`,
  border: 'none',
  borderRadius: vars.radius.sm,
  backgroundColor: 'transparent',
  color: vars.color.fg,
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:hover:not(:disabled), &:focus-visible': { backgroundColor: vars.color.surfaceMuted },
    '&:disabled': { opacity: 0.55, cursor: 'not-allowed' },
    // The menu's own ring would sit outside its clipped box; draw it inside.
    '&:focus-visible': { outlineOffset: '-2px' },
  },
});

export const itemDestructive = style({ color: vars.color.danger.text });
