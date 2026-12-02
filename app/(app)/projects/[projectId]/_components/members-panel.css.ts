import { style } from '@vanilla-extract/css';
import { vars } from '../../../../../components/ui/theme.css';

export const panel = style({
  display: 'grid',
  gap: vars.space.lg,
  padding: vars.space.lg,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surface,
});

export const heading = style({
  display: 'flex',
  alignItems: 'baseline',
  gap: vars.space.sm,
});

export const count = style({ color: vars.color.fgMuted, fontSize: vars.font.size.sm });

export const list = style({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'grid',
});

export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.md,
  padding: `${vars.space.sm} 0`,
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.color.border}` },
  },
});

export const identity = style({
  display: 'grid',
  flex: 1,
  minWidth: 0,
});

export const name = style({ overflowWrap: 'anywhere', fontWeight: vars.font.weight.medium });

export const email = style({
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
  overflowWrap: 'anywhere',
});

export const inviteForm = style({
  display: 'grid',
  gap: vars.space.md,
  justifyItems: 'start',
  maxWidth: '28rem',
});

export const inviteField = style({ width: '100%' });

export const status = style({ color: vars.color.fgMuted, fontSize: vars.font.size.sm, margin: 0 });
