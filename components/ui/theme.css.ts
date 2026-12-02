import {
  assignVars,
  createGlobalTheme,
  createGlobalThemeContract,
  globalStyle,
} from '@vanilla-extract/css';

/**
 * The design-system theme contract. Every style in `components/ui` and the app reads these
 * variables and nothing else, so changing a value here changes it everywhere.
 *
 * `color` and `shadow` have a light and a dark value. The light values below are the
 * defaults and also define the contract's shape. The dark values must supply every
 * `color` and `shadow` token (`assignVars` fails typecheck on a missing or extra key) and
 * apply through `prefers-color-scheme`. That is a plain CSS media query, so there is no
 * toggle, no script and no flash.
 *
 * Contrast: text pairs are at least 4.5:1 and borders that identify a control (`borderStrong`)
 * are at least 3:1 against `bg`, `surface` and `surfaceMuted` in both themes.
 */
const light = {
  color: {
    bg: '#ffffff',
    surface: '#ffffff',
    surfaceMuted: '#f3f4f6',
    fg: '#111827',
    fgMuted: '#4b5563',
    border: '#d1d5db',
    borderStrong: '#6b7280',
    focusRing: '#1d4ed8',
    backdrop: 'rgba(17, 24, 39, 0.55)',
    link: '#1d4ed8',
    accent: { bg: '#1d4ed8', bgHover: '#1e40af', fg: '#ffffff' },
    danger: {
      bg: '#b91c1c',
      bgHover: '#991b1b',
      fg: '#ffffff',
      text: '#b91c1c',
      subtleBg: '#fee2e2',
      subtleFg: '#7f1d1d',
    },
    badge: {
      neutral: { bg: '#e5e7eb', fg: '#1f2937' },
      low: { bg: '#dbeafe', fg: '#1e3a8a' },
      medium: { bg: '#fef3c7', fg: '#78350f' },
      high: { bg: '#fee2e2', fg: '#7f1d1d' },
      overdue: { bg: '#b91c1c', fg: '#ffffff' },
    },
    avatar: {
      blue: { bg: '#1d4ed8', fg: '#ffffff' },
      green: { bg: '#15803d', fg: '#ffffff' },
      amber: { bg: '#b45309', fg: '#ffffff' },
      rose: { bg: '#be123c', fg: '#ffffff' },
      violet: { bg: '#6d28d9', fg: '#ffffff' },
      teal: { bg: '#0f766e', fg: '#ffffff' },
    },
  },
  shadow: {
    sm: '0 1px 2px rgba(17, 24, 39, 0.12)',
    md: '0 4px 12px rgba(17, 24, 39, 0.16)',
    lg: '0 12px 32px rgba(17, 24, 39, 0.24)',
  },
  space: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.5rem',
    xxl: '2rem',
    xxxl: '3rem',
  },
  size: {
    controlSm: '2rem',
    controlMd: '2.75rem',
    avatarSm: '1.5rem',
    avatarMd: '2rem',
    avatarLg: '3rem',
  },
  radius: { sm: '0.25rem', md: '0.5rem', lg: '0.75rem', full: '9999px' },
  font: {
    family: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    size: {
      xs: '0.75rem',
      sm: '0.875rem',
      md: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      xxl: '1.5rem',
    },
    lineHeight: { tight: '1.25', normal: '1.5' },
    weight: { regular: '400', medium: '500', bold: '700' },
  },
  motion: {
    duration: { fast: '120ms', base: '200ms' },
    easing: 'cubic-bezier(0.2, 0, 0, 1)',
  },
};

type Light = typeof light;

const dark: Pick<Light, 'color' | 'shadow'> = {
  color: {
    bg: '#0b1020',
    surface: '#131a2e',
    surfaceMuted: '#1b2440',
    fg: '#e5e7eb',
    fgMuted: '#a3aec4',
    border: '#2d3756',
    borderStrong: '#7b86a3',
    focusRing: '#93c5fd',
    backdrop: 'rgba(0, 0, 0, 0.65)',
    link: '#7db3fb',
    accent: { bg: '#60a5fa', bgHover: '#93c5fd', fg: '#0b1020' },
    danger: {
      bg: '#f87171',
      bgHover: '#fca5a5',
      fg: '#1f0a0a',
      text: '#fca5a5',
      subtleBg: '#3b1214',
      subtleFg: '#fecaca',
    },
    badge: {
      neutral: { bg: '#2a3452', fg: '#e5e7eb' },
      low: { bg: '#172554', fg: '#bfdbfe' },
      medium: { bg: '#422006', fg: '#fde68a' },
      high: { bg: '#450a0a', fg: '#fecaca' },
      overdue: { bg: '#f87171', fg: '#1f0a0a' },
    },
    avatar: {
      blue: { bg: '#60a5fa', fg: '#0b1020' },
      green: { bg: '#4ade80', fg: '#0b1020' },
      amber: { bg: '#fbbf24', fg: '#0b1020' },
      rose: { bg: '#fb7185', fg: '#0b1020' },
      violet: { bg: '#a78bfa', fg: '#0b1020' },
      teal: { bg: '#2dd4bf', fg: '#0b1020' },
    },
  },
  shadow: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.5)',
    md: '0 4px 12px rgba(0, 0, 0, 0.55)',
    lg: '0 12px 32px rgba(0, 0, 0, 0.65)',
  },
};

export const vars = createGlobalThemeContract(light, (_value, path) => path.join('-'));

createGlobalTheme(':root', vars, light);

globalStyle(':root', {
  // Native controls (select popups, scrollbars, date pickers) follow the system theme too.
  colorScheme: 'light dark',
  '@media': {
    '(prefers-color-scheme: dark)': {
      vars: {
        ...assignVars(vars.color, dark.color),
        ...assignVars(vars.shadow, dark.shadow),
      },
    },
  },
});
