import { describe, expect, it } from 'vitest';
import { intentClass } from '~/utils/buttonStyles';
import { focusRingClass, type Intent } from '~/utils/intentStyles';
import { cn } from '~/utils/styles';

const INTENTS: Intent[] = [
  'primary',
  'secondary',
  'tertiary',
  'accent',
  'success',
  'warning',
  'error',
  'neutral',
];

describe('button intent classes', () => {
  it.each(['solid', 'outline', 'ghost'] as const)(
    'neutral %s uses the emphasis focus ring',
    (variant) => {
      const classes = intentClass(variant, 'neutral').split(' ');

      expect(classes).toContain('focus-visible:ring-emphasis');
      expect(classes).not.toContain('focus-visible:ring-border');
    }
  );
});

describe.each(['solid', 'outline', 'ghost'] as const)('%s button rings', (variant) => {
  it.each(INTENTS)('%s ring comes from focusRingClass', (intent) => {
    expect(intentClass(variant, intent).split(' ')).toContain(focusRingClass(intent));
  });
});

it.each(INTENTS)('link %s adds no intent ring', (intent) => {
  expect(intentClass('link', intent)).not.toMatch(/\bring-/);
});

const COLOUR_INTENTS = INTENTS.filter(
  (intent): intent is Exclude<Intent, 'neutral'> => intent !== 'neutral'
);

const RAW_TEXT_COLOUR =
  /^(hover:)?text-(background|link|primary|secondary|tertiary|accent|success|warning|error)(-hover)?$/;

it.each(COLOUR_INTENTS)('solid %s text is derived from the fill at rest and on hover', (intent) => {
  expect(intentClass('solid', intent).split(' ')).toEqual(
    expect.arrayContaining([`text-on-${intent}`, `hover:text-on-${intent}-hover`])
  );
});

it.each(['solid', 'outline', 'ghost', 'link'] as const)(
  '%s colour rows set no raw token text colour',
  (variant) => {
    for (const intent of COLOUR_INTENTS) {
      const raw = intentClass(variant, intent)
        .split(' ')
        .filter((c) => RAW_TEXT_COLOUR.test(c));
      expect(raw, `${variant} ${intent}`).toEqual([]);
    }
  }
);

it.each(COLOUR_INTENTS)('a consumer text colour replaces the derived solid %s text', (intent) => {
  const classes = cn(intentClass('solid', intent), 'text-white').split(' ');
  expect(classes).toContain('text-white');
  expect(classes).not.toContain(`text-on-${intent}`);
  expect(classes).toContain(`hover:text-on-${intent}-hover`);
});

it.each(COLOUR_INTENTS)(
  'outline %s keeps page text legible and takes hover text from the fill',
  (intent) => {
    expect(intentClass('outline', intent).split(' ')).toEqual(
      expect.arrayContaining([`text-legible-${intent}`, `hover:text-on-${intent}`])
    );
  }
);

it.each(COLOUR_INTENTS)('ghost %s keeps page text legible', (intent) => {
  expect(intentClass('ghost', intent).split(' ')).toContain(`text-legible-${intent}`);
});

it.each(COLOUR_INTENTS)('link %s keeps page text legible at rest and on hover', (intent) => {
  const token = intent === 'primary' ? 'link' : intent;
  expect(intentClass('link', intent).split(' ')).toEqual(
    expect.arrayContaining([`text-legible-${token}`, `hover:text-legible-${token}-hover`])
  );
});

it.each([
  ['solid', 'bg-surface text-normal hover:bg-elevated focus-visible:ring-emphasis'],
  ['outline', 'border-2 border-border text-normal hover:bg-surface focus-visible:ring-emphasis'],
  ['ghost', 'text-normal hover:bg-surface focus-visible:ring-emphasis'],
  ['link', 'text-normal hover:text-emphasis hover:underline'],
] as const)('neutral %s uses body text with no derived colour', (variant, expected) => {
  expect(intentClass(variant, 'neutral')).toBe(expected);
});
