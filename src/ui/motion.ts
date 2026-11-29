export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const easeOut = () => getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim();
