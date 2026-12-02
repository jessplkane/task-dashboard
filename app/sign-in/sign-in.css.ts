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
