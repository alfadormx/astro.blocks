import { experimental_AstroContainer as AstroContainer } from 'astro/container';

export type Component = Parameters<AstroContainer['renderToString']>[0];

export const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

export const attr = (html: string, name: string) => {
  const raw = html.match(new RegExp(`data-${name}="([^"]*)"`))?.[1];
  return raw === undefined ? undefined : JSON.parse(decode(raw));
};

export interface RenderOptions {
  props?: object;
  params?: Record<string, string | undefined>;
  path?: string;
}

export const renderPage = async (
  component: Component,
  { props = {}, params = {}, path = '/' }: RenderOptions = {}
) => {
  const container = await AstroContainer.create();
  return container.renderToString(component, {
    props: props as Record<string, unknown>,
    params,
    locals: {},
    request: new Request(`http://localhost${path}`),
  });
};
