export const isHosted = import.meta.env.MODE === 'cloudflare';
export const isDemo = import.meta.env.MODE === 'demo' || isHosted;
