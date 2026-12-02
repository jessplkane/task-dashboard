import { style } from '@vanilla-extract/css';
import { recipe, type RecipeVariants } from '@vanilla-extract/recipes';
import { vars } from './theme.css';

export const field = style({ display: 'grid', gap: vars.space.xs, alignContent: 'start' });

export const label = style({
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.medium,
});

export const hint = style({ fontSize: vars.font.size.sm, color: vars.color.fgMuted });

export const errorMessage = style({
  fontSize: vars.font.size.sm,
  color: vars.color.danger.text,
});

/** Text input, Textarea and Select share one control recipe. */
export const control = recipe({
  base: {
    width: '100%',
    minHeight: vars.size.controlMd,
    padding: `0 ${vars.space.md}`,
    backgroundColor: vars.color.surface,
    color: vars.color.fg,
    border: `1px solid ${vars.color.borderStrong}`,
    borderRadius: vars.radius.md,
    fontSize: vars.font.size.md,
    lineHeight: vars.font.lineHeight.normal,
    selectors: {
      '&::placeholder': { color: vars.color.fgMuted },
      '&:disabled': { opacity: 0.55, cursor: 'not-allowed' },
      '&[aria-invalid="true"]': {
        borderColor: vars.color.danger.text,
        borderWidth: '2px',
      },
    },
  },
  variants: {
    size: {
      sm: { minHeight: vars.size.controlSm, fontSize: vars.font.size.sm },
      md: {},
    },
  },
  defaultVariants: { size: 'md' },
});

export type ControlVariants = NonNullable<RecipeVariants<typeof control>>;

export const textarea = style({
  padding: `${vars.space.sm} ${vars.space.md}`,
  resize: 'vertical',
});

export const selectWrap = style({ position: 'relative', display: 'grid' });

export const select = style({
  appearance: 'none',
  // Room for the chevron.
  paddingRight: vars.space.xxxl,
  cursor: 'pointer',
});

/** A chevron drawn with borders, so it follows `currentColor` and both themes. */
export const chevron = style({
  position: 'absolute',
  top: '50%',
  right: vars.space.lg,
  width: '0.5rem',
  height: '0.5rem',
  borderRight: '2px solid currentColor',
  borderBottom: '2px solid currentColor',
  transform: 'translateY(-70%) rotate(45deg)',
  pointerEvents: 'none',
});
