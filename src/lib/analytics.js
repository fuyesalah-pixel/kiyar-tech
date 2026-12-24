const ENDPOINT = import.meta.env.VITE_ANALYTICS_ENDPOINT || '';

export function trackEvent(name, props = {}) {
  const payload = { name, props, ts: Date.now(), path: window.location.pathname };
  // Google Analytics (gtag) if available
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', name, props);
  }
  // Plausible if available
  if (typeof window !== 'undefined' && typeof window.plausible === 'function') {
    window.plausible(name, { props });
  }
  // Optional custom endpoint
  if (ENDPOINT) {
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true }).catch(() => {});
  }
  if (import.meta.env.DEV) console.debug('[analytics]', payload);
}

export function trackPageView() {
  trackEvent('page_view', { title: document.title });
}
