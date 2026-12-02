import { globalStyle } from '@vanilla-extract/css';
import { vars } from './theme.css';

// Reset
globalStyle('*, *::before, *::after', { boxSizing: 'border-box' });

globalStyle('html', { WebkitTextSizeAdjust: '100%' });

globalStyle('body, h1, h2, h3, h4, h5, h6, p, figure, dl, dd', { margin: 0 });

globalStyle('button, input, select, textarea', { font: 'inherit', color: 'inherit' });

globalStyle('img, svg, video', { maxWidth: '100%' });

globalStyle('[hidden]', { display: 'none !important' });

// Base
globalStyle('body', {
  backgroundColor: vars.color.bg,
  color: vars.color.fg,
  fontFamily: vars.font.family,
  fontSize: vars.font.size.md,
  lineHeight: vars.font.lineHeight.normal,
  WebkitFontSmoothing: 'antialiased',
});

globalStyle('h1', { fontSize: vars.font.size.xxl, lineHeight: vars.font.lineHeight.tight });
globalStyle('h2', { fontSize: vars.font.size.xl, lineHeight: vars.font.lineHeight.tight });
globalStyle('h3', { fontSize: vars.font.size.lg, lineHeight: vars.font.lineHeight.tight });

globalStyle('a', { color: vars.color.link });

// A modal Dialog does not stop the page behind it from scrolling.
globalStyle('body:has(dialog[open])', { overflow: 'hidden' });

// Every focusable element gets the same visible ring, on keyboard focus only.
globalStyle(':focus-visible', {
  outline: `2px solid ${vars.color.focusRing}`,
  outlineOffset: '2px',
});

// Opt out of motion when the system asks. Transitions and animations still end, so
// anything waiting on `transitionend` or `animationend` completes.
globalStyle('*, *::before, *::after', {
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      animationDuration: '0.01ms !important',
      animationIterationCount: '1 !important',
      transitionDuration: '0.01ms !important',
      scrollBehavior: 'auto',
    },
  },
});
