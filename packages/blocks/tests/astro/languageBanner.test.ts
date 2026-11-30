import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import LanguageBanner from '~/components/blocks/composite/LanguageBanner.astro';

const MESSAGES = { en: 'Prefer **English**?', es: '¿Prefieres leer en **español**?' };

const render = async (props: Record<string, unknown> = {}, path = '/') => {
  const container = await AstroContainer.create();
  return container.renderToString(LanguageBanner, {
    props,
    request: new Request(`http://localhost${path}`),
  });
};

const rootTag = (html: string) =>
  html.match(/<div\b[^>]*\sdata-language-banner(?=[\s>])[^>]*>/)?.[0] ?? '';
const messageTag = (html: string, code: string) =>
  html.match(
    new RegExp(`<span\\b[^>]*data-language-banner-message="${code}"[^>]*>[\\s\\S]*?</span>`)
  )?.[0] ?? '';
const boxTag = (html: string) =>
  html.match(/<div\b[^>]*\sdata-language-banner(?=[\s>])[^>]*>\s*(<div\b[^>]*>)/)?.[1] ?? '';
const closeTag = (html: string) =>
  html.match(/<button\b[^>]*data-language-banner-close[^>]*>/)?.[0] ?? '';
const currentLink = (html: string) => html.match(/<a\b[^>]*aria-current="page"[^>]*>/)?.[0] ?? '';

describe('LanguageBanner', () => {
  it('renders the root hidden', async () => {
    expect(rootTag(await render())).toMatch(/\shidden(?=[\s>=])/);
  });

  it('states the page language and the offered languages on the root', async () => {
    expect(rootTag(await render())).toContain('data-page-language="en"');
    expect(rootTag(await render())).toContain('data-languages="en es"');
    expect(rootTag(await render({}, '/es'))).toContain('data-page-language="es"');
  });

  it('is not ready on the server', async () => {
    expect(await render()).not.toContain('data-language-banner-ready');
  });

  it('renders every message hidden in its own language', async () => {
    const html = await render({ messages: MESSAGES });
    for (const code of ['en', 'es']) {
      const tag = messageTag(html, code);
      expect(tag).toContain(`lang="${code}"`);
      expect(tag).toMatch(/\shidden(?=[\s>=])/);
    }
    expect(messageTag(html, 'es')).toContain('<strong>español</strong>');
  });

  it('renders no message element without messages', async () => {
    expect(await render()).not.toContain('data-language-banner-message');
  });

  it('links every language and marks the page language current', async () => {
    const html = await render({}, '/es');
    expect(html).toContain('data-language-toggle');
    expect(currentLink(html)).toContain('lang="es"');
    expect(html).toMatch(/<a\b[^>]*href="\/"[^>]*lang="en"/);
  });

  it('passes languageToggle through to the toggle', async () => {
    const html = await render({ languageToggle: { preservePath: false } }, '/es/x');
    expect(html).toMatch(/<a\b[^>]*href="\/"[^>]*lang="en"/);
  });

  it('emphasises the languages to switch to over the current one', async () => {
    const html = await render();
    const otherLink = html.match(/<a\b[^>]*lang="es"[^>]*>/)?.[0] ?? '';
    expect(otherLink).toContain('border-primary');
    expect(currentLink(html)).not.toContain('bg-primary');
  });

  it('lets inactiveButtonConfig override the emphasis', async () => {
    const html = await render({
      languageToggle: { inactiveButtonConfig: { variant: 'solid', intent: 'secondary' } },
    });
    const otherLink = html.match(/<a\b[^>]*lang="es"[^>]*>/)?.[0] ?? '';
    expect(otherLink).toContain('bg-secondary');
    expect(otherLink).not.toContain('border-primary');
  });

  it('gives the close button a hover that shows on the bar', async () => {
    const tag = closeTag(await render());
    expect(tag).toContain('hover:bg-elevated');
    expect(tag).not.toContain('hover:bg-surface');
  });

  it('renders a close button with a default accessible name', async () => {
    expect(closeTag(await render())).toContain('aria-label="Close"');
  });

  it('lets a closeButton instance override the label', async () => {
    const html = await render({ closeButton: { 'aria-label': 'Cerrar' } });
    expect(closeTag(html)).toContain('aria-label="Cerrar"');
    expect(html).not.toContain('aria-label="Close"');
  });

  it('drops the close button when closeButton is false', async () => {
    expect(await render({ closeButton: false })).not.toContain('data-language-banner-close');
  });

  it('merges container over the internal box', async () => {
    const box = boxTag(await render({ container: { class: 'bg-primary' } }));
    expect(box).toContain('bg-primary');
    expect(box).not.toContain('bg-surface');
  });

  it('merges class onto the root', async () => {
    expect(rootTag(await render({ class: 'shadow-sm' }))).toContain('shadow-sm');
  });

  it('sticks below the Header offset when sticky', async () => {
    const root = rootTag(await render({ sticky: true }));
    expect(root).toContain('sticky');
    expect(root).toContain('top-(--scroll-padding-top,0px)');
    expect(root).toContain('z-30');
  });

  it('stays in flow by default', async () => {
    expect(rootTag(await render())).not.toMatch(/\bclass="[^"]*\bsticky\b/);
  });

  it('lets class cancel the sticky offset', async () => {
    const root = rootTag(await render({ sticky: true, class: 'top-0' }));
    expect(root).toContain('top-0');
    expect(root).not.toContain('top-(--scroll-padding-top,0px)');
  });
});
