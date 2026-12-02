import { keyframes, style } from '@vanilla-extract/css';
import { vars } from './theme.css';

const rise = keyframes({
  from: { opacity: 0, transform: 'translateY(0.5rem)' },
  to: { opacity: 1, transform: 'none' },
});

const fade = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

export const dialog = style({
  // The UA centres a modal dialog with `margin: auto`; keep that and cap the size.
  width: 'min(32rem, calc(100vw - 2rem))',
  maxHeight: 'calc(100dvh - 2rem)',
  padding: 0,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surface,
  color: vars.color.fg,
  boxShadow: vars.shadow.lg,
  selectors: {
    '&[open]': {
      display: 'flex',
      flexDirection: 'column',
      animation: `${rise} ${vars.motion.duration.base} ${vars.motion.easing}`,
    },
    '&::backdrop': {
      backgroundColor: vars.color.backdrop,
      animation: `${fade} ${vars.motion.duration.base} ${vars.motion.easing}`,
    },
  },
});

export const header = style({
  display: 'grid',
  gap: vars.space.xs,
  padding: `${vars.space.xl} ${vars.space.xl} 0`,
});

export const description = style({ color: vars.color.fgMuted, fontSize: vars.font.size.sm });

export const body = style({
  padding: vars.space.xl,
  overflowY: 'auto',
  minHeight: 0,
});

export const footer = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  gap: vars.space.sm,
  padding: `0 ${vars.space.xl} ${vars.space.xl}`,
});

/** Buttons at the end of a form that sits inside the body, where `footer` cannot reach. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  gap: vars.space.sm,
  marginTop: vars.space.lg,
});
