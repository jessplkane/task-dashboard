import { keyframes, style } from '@vanilla-extract/css';
import { recipe, type RecipeVariants } from '@vanilla-extract/recipes';
import { vars } from './theme.css';

const slideIn = keyframes({
  from: { opacity: 0, transform: 'translateY(0.5rem)' },
  to: { opacity: 1, transform: 'none' },
});

/**
 * The region is a manual `popover`, which puts it in the top layer: above a modal Dialog
 * and its backdrop. It ignores pointer events itself, so it never blocks the page; each
 * toast takes them back.
 */
export const region = style({
  position: 'fixed',
  inset: 'auto 0 0 auto',
  margin: 0,
  padding: vars.space.lg,
  border: 'none',
  background: 'transparent',
  overflow: 'visible',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.sm,
  width: 'min(26rem, 100vw)',
  maxWidth: '100vw',
  pointerEvents: 'none',
  selectors: { '&:not(:popover-open)': { display: 'none' } },
});

export const toast = recipe({
  base: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: vars.space.md,
    padding: `${vars.space.md} ${vars.space.lg}`,
    border: '1px solid transparent',
    borderRadius: vars.radius.md,
    boxShadow: vars.shadow.md,
    fontSize: vars.font.size.sm,
    pointerEvents: 'auto',
    animation: `${slideIn} ${vars.motion.duration.base} ${vars.motion.easing}`,
  },
  variants: {
    tone: {
      error: {
        backgroundColor: vars.color.danger.subtleBg,
        color: vars.color.danger.subtleFg,
        borderColor: vars.color.danger.text,
      },
      info: {
        backgroundColor: vars.color.surface,
        color: vars.color.fg,
        borderColor: vars.color.borderStrong,
      },
    },
  },
  defaultVariants: { tone: 'info' },
});

export type ToastVariants = NonNullable<RecipeVariants<typeof toast>>;

export const message = style({ flex: 1, minWidth: 0, overflowWrap: 'anywhere' });

export const dismiss = style({
  flexShrink: 0,
  minHeight: vars.size.controlSm,
  padding: `0 ${vars.space.sm}`,
  border: '1px solid currentColor',
  borderRadius: vars.radius.sm,
  backgroundColor: 'transparent',
  color: 'inherit',
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.medium,
  cursor: 'pointer',
});
