import type { ButtonProps } from '#types/button.types';
import { focusRingClass } from './intentStyles';

type Size = NonNullable<ButtonProps['size']>;
type Shape = NonNullable<ButtonProps['shape']>;
type Variant = NonNullable<ButtonProps['variant']>;
type Intent = NonNullable<ButtonProps['intent']>;

type SizeBranches = { mediaOnly: string; subtitle: string; vertical: string; horizontal: string };

const SIZE_CLASSES: Record<Size, SizeBranches> = {
  xs: {
    mediaOnly: 'size-6',
    subtitle: 'px-4 py-3',
    vertical: 'px-4 py-3 text-xs',
    horizontal: 'px-2.5 py-1.5 text-xs',
  },
  sm: {
    mediaOnly: 'size-8',
    subtitle: 'px-5 py-4',
    vertical: 'px-5 py-4 text-sm',
    horizontal: 'px-3 py-2 text-sm',
  },
  md: {
    mediaOnly: 'size-10',
    subtitle: 'px-6 py-5',
    vertical: 'px-6 py-5 text-[1rem]',
    horizontal: 'px-4 py-2 text-[1rem]',
  },
  lg: {
    mediaOnly: 'size-12',
    subtitle: 'px-8 py-6',
    vertical: 'px-8 py-6 text-lg',
    horizontal: 'px-5 py-3 text-lg',
  },
  xl: {
    mediaOnly: 'size-14',
    subtitle: 'px-10 py-8',
    vertical: 'px-10 py-8 text-xl',
    horizontal: 'px-6 py-4 text-xl',
  },
};

export function sizeClass(
  size: Size,
  {
    mediaOnly = false,
    subtitle = false,
    vertical = false,
  }: { mediaOnly?: boolean; subtitle?: boolean; vertical?: boolean } = {}
): string {
  const s = SIZE_CLASSES[size];
  return mediaOnly ? s.mediaOnly : subtitle ? s.subtitle : vertical ? s.vertical : s.horizontal;
}

export function shapeClass(shape: Shape, mediaOnly = false): string {
  return {
    rounded: 'rounded-md',
    square: mediaOnly ? 'rounded-none' : 'rounded-sm',
    pill: 'rounded-full',
  }[shape];
}

const INTENT_CLASSES: Record<Variant, Record<Intent, string>> = {
  solid: {
    primary: `bg-primary text-on-primary hover:bg-primary-hover hover:text-on-primary-hover ${focusRingClass('primary')}`,
    secondary: `bg-secondary text-on-secondary hover:bg-secondary-hover hover:text-on-secondary-hover ${focusRingClass('secondary')}`,
    tertiary: `bg-tertiary text-on-tertiary hover:bg-tertiary-hover hover:text-on-tertiary-hover ${focusRingClass('tertiary')}`,
    accent: `bg-accent text-on-accent hover:bg-accent-hover hover:text-on-accent-hover ${focusRingClass('accent')}`,
    success: `bg-success text-on-success hover:bg-success-hover hover:text-on-success-hover ${focusRingClass('success')}`,
    warning: `bg-warning text-on-warning hover:bg-warning-hover hover:text-on-warning-hover ${focusRingClass('warning')}`,
    error: `bg-error text-on-error hover:bg-error-hover hover:text-on-error-hover ${focusRingClass('error')}`,
    neutral: `bg-surface text-normal hover:bg-elevated ${focusRingClass('neutral')}`,
  },
  outline: {
    primary: `border-2 border-primary text-legible-primary hover:bg-primary hover:text-on-primary ${focusRingClass('primary')}`,
    secondary: `border-2 border-secondary text-legible-secondary hover:bg-secondary hover:text-on-secondary ${focusRingClass('secondary')}`,
    tertiary: `border-2 border-tertiary text-legible-tertiary hover:bg-tertiary hover:text-on-tertiary ${focusRingClass('tertiary')}`,
    accent: `border-2 border-accent text-legible-accent hover:bg-accent hover:text-on-accent ${focusRingClass('accent')}`,
    success: `border-2 border-success text-legible-success hover:bg-success hover:text-on-success ${focusRingClass('success')}`,
    warning: `border-2 border-warning text-legible-warning hover:bg-warning hover:text-on-warning ${focusRingClass('warning')}`,
    error: `border-2 border-error text-legible-error hover:bg-error hover:text-on-error ${focusRingClass('error')}`,
    neutral: `border-2 border-border text-normal hover:bg-surface ${focusRingClass('neutral')}`,
  },
  ghost: {
    primary: `text-legible-primary hover:bg-primary/10 ${focusRingClass('primary')}`,
    secondary: `text-legible-secondary hover:bg-secondary/10 ${focusRingClass('secondary')}`,
    tertiary: `text-legible-tertiary hover:bg-tertiary/10 ${focusRingClass('tertiary')}`,
    accent: `text-legible-accent hover:bg-accent/10 ${focusRingClass('accent')}`,
    success: `text-legible-success hover:bg-success/10 ${focusRingClass('success')}`,
    warning: `text-legible-warning hover:bg-warning/10 ${focusRingClass('warning')}`,
    error: `text-legible-error hover:bg-error/10 ${focusRingClass('error')}`,
    neutral: `text-normal hover:bg-surface ${focusRingClass('neutral')}`,
  },
  link: {
    primary: 'text-legible-link hover:text-legible-link-hover hover:underline',
    secondary: 'text-legible-secondary hover:text-legible-secondary-hover hover:underline',
    tertiary: 'text-legible-tertiary hover:text-legible-tertiary-hover hover:underline',
    accent: 'text-legible-accent hover:text-legible-accent-hover hover:underline',
    success: 'text-legible-success hover:text-legible-success-hover hover:underline',
    warning: 'text-legible-warning hover:text-legible-warning-hover hover:underline',
    error: 'text-legible-error hover:text-legible-error-hover hover:underline',
    neutral: 'text-normal hover:text-emphasis hover:underline',
  },
};

export function intentClass(variant: Variant, intent: Intent): string {
  return INTENT_CLASSES[variant][intent];
}

const MEDIA_SIZE_CLASSES: Record<Size, string> = {
  xs: 'size-3',
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
  xl: 'size-7',
};

export function mediaSizeClass(size: Size): string {
  return MEDIA_SIZE_CLASSES[size];
}
