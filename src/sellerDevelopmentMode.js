const LOCALHOST_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export function isSellerDevelopmentModeEnabled() {
  return import.meta.env.DEV
    && import.meta.env.VITE_SELLER_DEV_MODE === 'true'
    && typeof window !== 'undefined'
    && LOCALHOST_HOSTNAMES.has(window.location.hostname.toLowerCase());
}
