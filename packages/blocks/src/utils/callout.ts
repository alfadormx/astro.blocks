import type { CalloutIntent } from '#types/callout.types';

export const DEFAULT_CALLOUT_ICON: Record<CalloutIntent, string> = {
  primary: 'heroicons:information-circle',
  secondary: 'heroicons:information-circle',
  tertiary: 'heroicons:information-circle',
  accent: 'heroicons:light-bulb',
  success: 'heroicons:check-circle',
  warning: 'heroicons:exclamation-triangle',
  error: 'heroicons:x-circle',
  neutral: 'heroicons:information-circle',
};
