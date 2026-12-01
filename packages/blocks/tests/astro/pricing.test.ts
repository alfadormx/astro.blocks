import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Pricing from '~/components/blocks/composite/Pricing.astro';
import type { PricingProps, PricingTier } from '~/types/pricing.types';

const render = async (description: string) => {
  const container = await AstroContainer.create();
  return container.renderToString(Pricing, {
    props: {
      tiers: [
        {
          name: 'Team',
          description,
          price: { monthly: 10 },
          features: ['One'],
          action: { label: 'Buy', href: '#' },
        },
      ],
    },
  });
};

describe('Pricing rich text', () => {
  it('renders Markdown emphasis inside a tier description', async () => {
    const html = await render('**Best** for teams');

    expect(html).toMatch(/<p class="[^"]*">\s*<strong>Best<\/strong> for teams\s*<\/p>/);
  });
});

type OrderOverrides = {
  tier?: Partial<PricingTier>;
  defaultTierConfig?: PricingProps['defaultTierConfig'];
  highlightedTierConfig?: PricingProps['highlightedTierConfig'];
};

const action = { label: 'Buy', href: '#' };

const highlightedClassTokens = async ({
  tier,
  defaultTierConfig,
  highlightedTierConfig,
}: OrderOverrides = {}) => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(Pricing, {
    props: {
      tiers: [
        { name: 'Basic', price: { monthly: 5 }, features: ['One'], action },
        {
          name: 'Team',
          price: { monthly: 10 },
          features: ['One'],
          action,
          highlighted: true,
          ...tier,
        },
        { name: 'Scale', price: { monthly: 20 }, features: ['One'], action },
      ],
      defaultTierConfig,
      highlightedTierConfig,
    },
  });
  const cls = html.match(/<div class="([^"]*)"[^>]*\bdata-highlighted\b/)?.[1] ?? '';
  return cls.split(/\s+/).filter(Boolean);
};

describe('Pricing highlighted tier order', () => {
  it("a highlighted tier's own order-last beats the move-first default", async () => {
    const tokens = await highlightedClassTokens({ tier: { class: 'order-last' } });

    expect(tokens).toContain('order-last');
    expect(tokens).not.toContain('order-first');
  });

  it('highlightedTierConfig order-none beats the move-first default', async () => {
    const tokens = await highlightedClassTokens({ highlightedTierConfig: { class: 'order-none' } });

    expect(tokens).toContain('order-none');
    expect(tokens).not.toContain('order-first');
  });

  it('defaultTierConfig order-last beats the move-first default', async () => {
    const tokens = await highlightedClassTokens({ defaultTierConfig: { class: 'order-last' } });

    expect(tokens).toContain('order-last');
    expect(tokens).not.toContain('order-first');
  });

  it('with no consumer order the highlighted tier moves first until three columns', async () => {
    const tokens = await highlightedClassTokens();

    expect(tokens).toContain('order-first');
    expect(tokens).toContain('@3xl:order-none');
  });
});

const renderTier = async (tier: Partial<PricingTier>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Pricing, {
    props: {
      tiers: [{ name: 'Team', price: { monthly: 10 }, features: ['One'], action, ...tier }],
    },
  });
};

describe('Pricing tier name', () => {
  it('renders the name as an h3 through Headline', async () => {
    const html = await renderTier({});

    expect(html).toMatch(/<div [^>]*data-headline[^>]*>\s*<h3 [^>]*>Team<\/h3>\s*<\/div>/);
  });

  it('renders the name at nameTag', async () => {
    const html = await renderTier({ nameTag: 'h4' });

    expect(html).toMatch(/data-headline[^>]*>\s*<h4 [^>]*>Team<\/h4>/);
  });

  it('keeps the name plain text', async () => {
    const html = await renderTier({ name: '*Pro* & Co' });

    expect(html).toMatch(/<h3 [^>]*>\*Pro\* &amp; Co<\/h3>/);
  });
});

describe('Pricing tier name alignment', () => {
  it('inherits the tier alignment instead of forcing left', async () => {
    const html = await renderTier({ class: 'text-center' });
    const wrapper = html.match(/<div [^>]*class="([^"]*)"[^>]*data-headline/)?.[1] ?? '';

    expect(wrapper).not.toMatch(/\btext-left\b/);
  });
});

describe('Pricing billing toggle options', () => {
  const tiers = [{ name: 'Team', price: { monthly: 10, yearly: 100 }, features: ['One'], action }];
  const radio = (html: string, code: string) =>
    html.match(new RegExp(`<input\\b[^>]*\\bvalue="${code}"[^>]*>`))?.[0] ?? '';

  it('keeps Monthly selected when the instance sets labels-only options', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Pricing, {
      props: {
        tiers,
        toggleGroup: { options: [{ label: 'Per month' }, { label: 'Per year' }] },
      },
    });

    expect(radio(html, 'monthly')).toMatch(/\schecked\b/);
    expect(radio(html, 'yearly')).not.toMatch(/\schecked\b/);
    expect(html).toContain('Per month');
    expect(html).toContain('Per year');
  });
});
