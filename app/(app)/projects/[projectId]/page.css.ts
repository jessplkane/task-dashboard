import { style } from '@vanilla-extract/css';
import { vars } from '../../../../components/ui/theme.css';

export const back = style({ fontSize: vars.font.size.sm, width: 'fit-content' });

export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: vars.space.lg,
});

export const titleBlock = style({ display: 'grid', gap: vars.space.sm, minWidth: 0 });

export const titleRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space.md,
});

export const title = style({ overflowWrap: 'anywhere' });

export const description = style({
  color: vars.color.fgMuted,
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
});

export const actions = style({ display: 'flex', flexWrap: 'wrap', gap: vars.space.sm });
