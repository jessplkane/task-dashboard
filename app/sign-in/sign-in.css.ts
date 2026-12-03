import { style } from '@vanilla-extract/css';
import { vars } from '../../components/ui/theme.css';

export const main = style({
  maxWidth: 400,
  margin: '0 auto',
  padding: vars.space.lg,
  display: 'grid',
  gap: vars.space.lg,
});

export const error = style({ color: vars.color.danger.text, margin: 0 });

export const demo = style({
  display: 'grid',
  gap: vars.space.sm,
  paddingTop: vars.space.lg,
  borderTop: `1px solid ${vars.color.border}`,
});

export const demoHeading = style({ margin: 0, fontSize: vars.font.size.md });

export const demoText = style({ margin: 0, color: vars.color.fgMuted });

export const demoChoices = style({
  display: 'grid',
  gap: vars.space.sm,
});
