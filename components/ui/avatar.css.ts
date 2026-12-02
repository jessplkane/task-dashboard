import { recipe, type RecipeVariants } from '@vanilla-extract/recipes';
import { vars } from './theme.css';

const tone = (name: keyof typeof vars.color.avatar) => ({
  backgroundColor: vars.color.avatar[name].bg,
  color: vars.color.avatar[name].fg,
});

export const avatar = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderRadius: vars.radius.full,
    fontWeight: vars.font.weight.bold,
    lineHeight: 1,
    userSelect: 'none',
  },
  variants: {
    size: {
      sm: { width: vars.size.avatarSm, height: vars.size.avatarSm, fontSize: vars.font.size.xs },
      md: { width: vars.size.avatarMd, height: vars.size.avatarMd, fontSize: vars.font.size.sm },
      lg: { width: vars.size.avatarLg, height: vars.size.avatarLg, fontSize: vars.font.size.lg },
    },
    tone: {
      blue: tone('blue'),
      green: tone('green'),
      amber: tone('amber'),
      rose: tone('rose'),
      violet: tone('violet'),
      teal: tone('teal'),
    },
  },
  defaultVariants: { size: 'md' },
});

export type AvatarVariants = NonNullable<RecipeVariants<typeof avatar>>;
