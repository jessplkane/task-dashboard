import { keyframes, style } from '@vanilla-extract/css';
import { recipe, type RecipeVariants } from '@vanilla-extract/recipes';
import { vars } from './theme.css';

/**
 * Shared by Button and IconButton. The variant colours live here so both stay in step.
 * Hover applies only to enabled buttons.
 */
const control = {
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: vars.space.sm,
    border: '1px solid transparent',
    borderRadius: vars.radius.md,
    fontWeight: vars.font.weight.medium,
    lineHeight: vars.font.lineHeight.tight,
    textDecoration: 'none',
    cursor: 'pointer',
    transition: `background-color ${vars.motion.duration.fast} ${vars.motion.easing}, border-color ${vars.motion.duration.fast} ${vars.motion.easing}`,
    selectors: {
      '&:disabled': { opacity: 0.55, cursor: 'not-allowed' },
    },
  },
  variant: {
    primary: {
      backgroundColor: vars.color.accent.bg,
      color: vars.color.accent.fg,
      selectors: { '&:hover:not(:disabled)': { backgroundColor: vars.color.accent.bgHover } },
    },
    secondary: {
      backgroundColor: vars.color.surface,
      color: vars.color.fg,
      borderColor: vars.color.borderStrong,
      selectors: { '&:hover:not(:disabled)': { backgroundColor: vars.color.surfaceMuted } },
    },
    ghost: {
      backgroundColor: 'transparent',
      color: vars.color.fg,
      selectors: { '&:hover:not(:disabled)': { backgroundColor: vars.color.surfaceMuted } },
    },
    danger: {
      backgroundColor: vars.color.danger.bg,
      color: vars.color.danger.fg,
      selectors: { '&:hover:not(:disabled)': { backgroundColor: vars.color.danger.bgHover } },
    },
  },
} as const;

export const button = recipe({
  base: control.base,
  variants: {
    variant: control.variant,
    size: {
      sm: {
        minHeight: vars.size.controlSm,
        padding: `0 ${vars.space.md}`,
        fontSize: vars.font.size.sm,
      },
      md: {
        minHeight: vars.size.controlMd,
        padding: `0 ${vars.space.lg}`,
        fontSize: vars.font.size.md,
      },
    },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

export const iconButton = recipe({
  base: { ...control.base, flexShrink: 0, padding: 0 },
  variants: {
    variant: control.variant,
    size: {
      sm: { width: vars.size.controlSm, height: vars.size.controlSm },
      md: { width: vars.size.controlMd, height: vars.size.controlMd },
    },
  },
  defaultVariants: { variant: 'ghost', size: 'md' },
});

export type ButtonVariants = NonNullable<RecipeVariants<typeof button>>;
export type IconButtonVariants = NonNullable<RecipeVariants<typeof iconButton>>;

const spin = keyframes({ to: { transform: 'rotate(360deg)' } });

export const spinner = style({
  display: 'inline-block',
  width: '1em',
  height: '1em',
  border: '2px solid currentColor',
  borderRightColor: 'transparent',
  borderRadius: vars.radius.full,
  animation: `${spin} 0.8s linear infinite`,
  // The global reduced-motion rule leaves the ring static, which still reads as "busy".
});
