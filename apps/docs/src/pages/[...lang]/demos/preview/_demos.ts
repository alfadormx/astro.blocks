export const DEMOS = ['saas', 'portfolio', 'local', 'jewellery', 'academy'] as const;
export type Demo = (typeof DEMOS)[number];
