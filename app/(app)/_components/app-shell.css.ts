import { style } from '@vanilla-extract/css';
import { vars } from '../../../components/ui/theme.css';

export const header = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space.lg,
  padding: `${vars.space.md} ${vars.space.xl}`,
  borderBottom: `1px solid ${vars.color.border}`,
  backgroundColor: vars.color.surface,
});

export const brand = style({
  color: vars.color.fg,
  fontWeight: vars.font.weight.bold,
  fontSize: vars.font.size.lg,
  textDecoration: 'none',
});

export const account = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.md,
  minWidth: 0,
});

export const accountName = style({
  fontSize: vars.font.size.sm,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  // A phone leaves little room; the avatar still identifies the User.
  '@media': { '(max-width: 30rem)': { display: 'none' } },
});

export const main = style({
  width: '100%',
  maxWidth: '60rem',
  margin: '0 auto',
  padding: vars.space.xl,
  display: 'grid',
  gap: vars.space.xl,
  alignContent: 'start',
});
