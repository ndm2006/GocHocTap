export const isHosted = import.meta.env.MODE === 'cloudflare';
export const isDemo = import.meta.env.MODE === 'demo' || isHosted;
export const isD1Preview = import.meta.env.MODE === 'd1-preview';
export const isD1Live = import.meta.env.MODE === 'd1-live';
