import { style } from '@vanilla-extract/css';
import { vars } from '../../components/ui/theme.css';

export const page = style({
  maxWidth: '60rem',
  margin: '0 auto',
  padding: vars.space.xl,
  display: 'grid',
  gap: vars.space.xxl,
});

export const section = style({
  display: 'grid',
  gap: vars.space.lg,
  padding: vars.space.xl,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surface,
});

export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space.md,
});

export const fields = style({
  display: 'grid',
  gap: vars.space.lg,
  gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
});

export const note = style({ color: vars.color.fgMuted, fontSize: vars.font.size.sm });
