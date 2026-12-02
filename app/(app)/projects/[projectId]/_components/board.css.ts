import { style } from '@vanilla-extract/css';
import { vars } from '../../../../../components/ui/theme.css';

export const board = style({ display: 'grid', gap: vars.space.lg, minWidth: 0 });

export const toolbar = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space.md,
});

// The columns scroll sideways when they do not fit, so a phone shows one and a half at a time.
// The region is focusable, which keyboard users need to scroll it.
export const columns = style({
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: 'minmax(17rem, 1fr)',
  alignItems: 'start',
  gap: vars.space.lg,
  overflowX: 'auto',
  paddingBottom: vars.space.sm,
  scrollSnapType: 'x proximity',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${vars.color.focusRing}`,
      outlineOffset: '2px',
    },
  },
});

export const column = style({
  display: 'grid',
  alignContent: 'start',
  gap: vars.space.md,
  minWidth: 0,
  padding: vars.space.md,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surfaceMuted,
  scrollSnapAlign: 'start',
});

export const columnHeading = style({
  display: 'flex',
  alignItems: 'baseline',
  gap: vars.space.sm,
  fontSize: vars.font.size.md,
});

export const count = style({
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.regular,
});

export const taskList = style({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'grid',
  gap: vars.space.sm,
});

export const empty = style({
  margin: 0,
  padding: vars.space.md,
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
  textAlign: 'center',
});

export const card = style({
  display: 'grid',
  gap: vars.space.sm,
  padding: vars.space.md,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  backgroundColor: vars.color.surface,
});

export const cardTitle = style({
  margin: 0,
  fontSize: vars.font.size.md,
  fontWeight: vars.font.weight.medium,
  overflowWrap: 'anywhere',
});

export const cardDescription = style({
  margin: 0,
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  overflowWrap: 'anywhere',
});

export const cardMeta = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space.sm,
});

export const cardFooter = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space.sm,
});

export const deadline = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  color: vars.color.fgMuted,
  fontSize: vars.font.size.sm,
});
