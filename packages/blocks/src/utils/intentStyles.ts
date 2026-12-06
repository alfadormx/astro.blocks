import type { ButtonProps } from '#types/button.types';

export type Intent = NonNullable<ButtonProps['intent']>;

type FocusPrefix = 'focus-visible' | 'has-focus-visible';

// Full literal class strings so Tailwind's scanner sees every one.
const FOCUS_RING: Record<FocusPrefix, Record<Intent, string>> = {
  'focus-visible': {
    primary: 'focus-visible:ring-primary',
    secondary: 'focus-visible:ring-secondary',
    tertiary: 'focus-visible:ring-tertiary',
    accent: 'focus-visible:ring-accent',
    success: 'focus-visible:ring-success',
    warning: 'focus-visible:ring-warning',
    error: 'focus-visible:ring-error',
    neutral: 'focus-visible:ring-emphasis',
  },
  'has-focus-visible': {
    primary: 'has-focus-visible:ring-primary',
    secondary: 'has-focus-visible:ring-secondary',
    tertiary: 'has-focus-visible:ring-tertiary',
    accent: 'has-focus-visible:ring-accent',
    success: 'has-focus-visible:ring-success',
    warning: 'has-focus-visible:ring-warning',
    error: 'has-focus-visible:ring-error',
    neutral: 'has-focus-visible:ring-emphasis',
  },
};

const SELECTED_BORDER: Record<Intent, string> = {
  primary: 'border-primary',
  secondary: 'border-secondary',
  tertiary: 'border-tertiary',
  accent: 'border-accent',
  success: 'border-success',
  warning: 'border-warning',
  error: 'border-error',
  neutral: 'border-emphasis',
};

const SELECTED_FILL: Record<Intent, string> = {
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  tertiary: 'bg-tertiary',
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  neutral: 'bg-emphasis',
};

const CHECKED_FILL: Record<Intent, string> = {
  primary: 'checked:bg-primary checked:border-primary',
  secondary: 'checked:bg-secondary checked:border-secondary',
  tertiary: 'checked:bg-tertiary checked:border-tertiary',
  accent: 'checked:bg-accent checked:border-accent',
  success: 'checked:bg-success checked:border-success',
  warning: 'checked:bg-warning checked:border-warning',
  error: 'checked:bg-error checked:border-error',
  neutral: 'checked:bg-emphasis checked:border-emphasis',
};

const FOCUS_BORDER: Record<Intent, string> = {
  primary: 'focus:border-primary',
  secondary: 'focus:border-secondary',
  tertiary: 'focus:border-tertiary',
  accent: 'focus:border-accent',
  success: 'focus:border-success',
  warning: 'focus:border-warning',
  error: 'focus:border-error',
  neutral: 'focus:border-emphasis',
};

const CALLOUT_SURFACE: Record<Intent, string> = {
  primary: 'bg-primary/10 border-primary/30 border-l-primary',
  secondary: 'bg-secondary/10 border-secondary/30 border-l-secondary',
  tertiary: 'bg-tertiary/10 border-tertiary/30 border-l-tertiary',
  accent: 'bg-accent/10 border-accent/30 border-l-accent',
  success: 'bg-success/10 border-success/30 border-l-success',
  warning: 'bg-warning/10 border-warning/30 border-l-warning',
  error: 'bg-error/10 border-error/30 border-l-error',
  neutral: 'bg-surface border-border border-l-border-emphasis',
};

const BADGE_SURFACE: Record<Intent, string> = {
  primary: 'border-primary bg-primary text-on-primary',
  secondary: 'border-secondary bg-secondary text-on-secondary',
  tertiary: 'border-tertiary bg-tertiary text-on-tertiary',
  accent: 'border-accent bg-accent text-on-accent',
  success: 'border-success bg-success text-on-success',
  warning: 'border-warning bg-warning text-on-warning',
  error: 'border-error bg-error text-on-error',
  neutral: 'border-border text-emphasis',
};

const LEGIBLE_TEXT: Record<Intent, string> = {
  primary: 'text-legible-primary',
  secondary: 'text-legible-secondary',
  tertiary: 'text-legible-tertiary',
  accent: 'text-legible-accent',
  success: 'text-legible-success',
  warning: 'text-legible-warning',
  error: 'text-legible-error',
  neutral: 'text-muted',
};

export function focusRingClass(intent: Intent, prefix: FocusPrefix = 'focus-visible'): string {
  return FOCUS_RING[prefix][intent];
}

export function selectedBorderClass(intent: Intent): string {
  return SELECTED_BORDER[intent];
}

export function selectedFillClass(intent: Intent): string {
  return SELECTED_FILL[intent];
}

export function focusBorderClass(intent: Intent): string {
  return FOCUS_BORDER[intent];
}

export function checkedFillClass(intent: Intent): string {
  return CHECKED_FILL[intent];
}

export function calloutSurfaceClass(intent: Intent): string {
  return CALLOUT_SURFACE[intent];
}

export function badgeSurfaceClass(intent: Intent): string {
  return BADGE_SURFACE[intent];
}

export function legibleTextClass(intent: Intent): string {
  return LEGIBLE_TEXT[intent];
}
