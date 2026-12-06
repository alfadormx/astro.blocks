import { describe, expect, it } from 'vitest';
import { entryStrings } from '~/utils/entryStrings';

describe('entryStrings.partCount', () => {
  it.each([
    ['en', 1, '1 part'],
    ['en', 3, '3 parts'],
    ['es', 1, '1 parte'],
    ['es', 3, '3 partes'],
    ['fr', 2, '2 parts'],
  ])('counts in %s: %s → %s', (langCode, n, expected) => {
    expect(entryStrings(langCode).partCount(n)).toBe(expected);
  });
});
