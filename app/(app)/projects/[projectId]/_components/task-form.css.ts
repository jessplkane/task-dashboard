import { style } from '@vanilla-extract/css';
import { vars } from '../../../../../components/ui/theme.css';

export const pair = style({
  display: 'grid',
  gap: vars.space.lg,
  gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))',
});

export const confirm = style({ display: 'grid', gap: vars.space.lg });

export const confirmText = style({ margin: 0, overflowWrap: 'anywhere' });

export const spread = style({ marginRight: 'auto' });
