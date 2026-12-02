import { globalStyle, style } from '@vanilla-extract/css';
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

export const cardHeader = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: vars.space.sm,
});

// The handle is the only part of a card that starts a drag, so the rest of the card (and the
// column) still scrolls under a finger. `touch-action: none` is what lets a touch drag start there.
export const handle = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: vars.size.controlSm,
  height: vars.size.controlSm,
  margin: `-${vars.space.xs} -${vars.space.xs} 0 0`,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.sm,
  background: 'none',
  color: vars.color.fgMuted,
  cursor: 'grab',
  touchAction: 'none',
  selectors: {
    '&:hover': { color: vars.color.fg, backgroundColor: vars.color.surfaceMuted },
    '&:active': { cursor: 'grabbing' },
  },
});

// The card the drag left behind: a placeholder showing where it will go if dropped now. A dashed outline marks where the card will land. The content is hidden with `opacity: 0` so
// the handle keeps keyboard focus while the card is held.
export const cardDragging = style({
  borderStyle: 'dashed',
  borderColor: vars.color.borderStrong,
  backgroundColor: 'transparent',
});
globalStyle(`${cardDragging} > *`, { opacity: 0 });

// The card that follows the pointer.
export const cardOverlay = style({
  boxShadow: vars.shadow.lg,
  cursor: 'grabbing',
});

export const columnOver = style({ borderColor: vars.color.accent.bg });

export const footerControls = style({ display: 'flex', alignItems: 'center', gap: vars.space.sm });

export const visuallyHidden = style({
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
});
