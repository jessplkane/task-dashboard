import { recipe, type RecipeVariants } from '@vanilla-extract/recipes';
import { vars } from './theme.css';

/**
 * `neutral`, `low`, `medium` and `high` are the Priority values (`neutral` is None);
 * `overdue` marks an Overdue Task. The label text always carries the meaning, so colour is
 * never the only signal.
 */
export const badge = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: `0 ${vars.space.sm}`,
    minHeight: '1.5rem',
    borderRadius: vars.radius.full,
    fontSize: vars.font.size.xs,
    fontWeight: vars.font.weight.medium,
    lineHeight: vars.font.lineHeight.tight,
    whiteSpace: 'nowrap',
  },
  variants: {
    tone: {
      neutral: { backgroundColor: vars.color.badge.neutral.bg, color: vars.color.badge.neutral.fg },
      low: { backgroundColor: vars.color.badge.low.bg, color: vars.color.badge.low.fg },
      medium: { backgroundColor: vars.color.badge.medium.bg, color: vars.color.badge.medium.fg },
      high: { backgroundColor: vars.color.badge.high.bg, color: vars.color.badge.high.fg },
      overdue: {
        backgroundColor: vars.color.badge.overdue.bg,
        color: vars.color.badge.overdue.fg,
        fontWeight: vars.font.weight.bold,
      },
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export type BadgeVariants = NonNullable<RecipeVariants<typeof badge>>;
