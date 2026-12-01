import { describe, expect, it } from 'vitest';
import configBuilder, {
  getI18N,
  type Config,
  type I18NLanguage,
} from '~/integration/utils/configBuilder';

const fr: I18NLanguage = {
  code: 'fr',
  locale: 'fr-FR',
  basePath: '/',
  direction: 'ltr',
  label: 'Français',
};
const en: I18NLanguage = {
  code: 'en',
  locale: 'en-GB',
  basePath: '/en',
  direction: 'ltr',
  label: 'English',
};
const englishDefault: I18NLanguage = {
  code: 'en',
  locale: 'en-US',
  basePath: '/',
  direction: 'ltr',
  label: 'English',
};

const i18nOf = (i18n: unknown) => getI18N({ i18n } as Config);

describe('getI18N', () => {
  it('keeps a full site language exactly as given', () => {
    expect(i18nOf({ default: 'fr', languages: [fr] })).toEqual({ default: 'fr', languages: [fr] });
  });

  it('replaces the default languages with the site list', () => {
    expect(i18nOf({ default: 'fr', languages: [fr, en] })).toEqual({
      default: 'fr',
      languages: [fr, en],
    });
  });

  it('rejects a partial language, naming its code and the first missing field', () => {
    expect(() => i18nOf({ default: 'fr', languages: [{ code: 'fr' }] })).toThrow(
      'i18n.languages[0] ("fr") is missing "locale"'
    );
  });

  it('rejects a language without a code by its index', () => {
    expect(() => i18nOf({ default: 'fr', languages: [fr, { ...en, code: undefined }] })).toThrow(
      'i18n.languages[1] is missing "code"'
    );
  });

  it('rejects an empty language list', () => {
    expect(() => i18nOf({ default: 'fr', languages: [] })).toThrow('i18n.languages is empty');
  });

  it('rejects a default that is not a listed code', () => {
    expect(() => i18nOf({ default: 'de', languages: [fr, en] })).toThrow(
      'i18n.default "de" is not one of fr, en'
    );
  });

  it('rejects a site list without a default, which falls back to en', () => {
    expect(() => i18nOf({ languages: [fr] })).toThrow('i18n.default "en" is not one of fr');
  });

  it.each([undefined, null])('gives the English default when i18n is %s', (i18n) => {
    expect(i18nOf(i18n)).toEqual({ default: 'en', languages: [englishDefault] });
  });
});

describe('configBuilder METADATA', () => {
  it('takes site metadata arrays whole and keeps the default Open Graph type', () => {
    const images = [{ url: '/og.png', width: 1200, height: 630, alt: 'Site', type: 'image/png' }];
    const { METADATA } = configBuilder({
      metadata: { keywords: ['a', 'b'], openGraph: { images } },
    });

    expect(METADATA.keywords).toEqual(['a', 'b']);
    expect(METADATA.openGraph).toEqual({ type: 'website', images });
  });
});

describe('configBuilder SITE', () => {
  it('has no logo key', () => {
    expect(Object.keys(configBuilder({}).SITE)).not.toContain('logo');
  });
});
