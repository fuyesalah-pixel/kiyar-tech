export function normalizePath(p) {
  if (!p) return '/';
  let path = p.split('?')[0].split('#')[0];
  if (!path.startsWith('/')) path = '/' + path;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path || '/';
}

export function getRoute(pathname) {
  const p = normalizePath(pathname);
  if (p === '/admin') return { name: 'admin' };
  if (p.startsWith('/work/')) return { name: 'case-study', projectId: p.slice('/work/'.length) };
  if (p === '/work') return { name: 'work' };
  if (p.startsWith('/services/')) return { name: 'service', serviceId: p.slice('/services/'.length) };
  if (p === '/services') return { name: 'services' };
  if (p === '/insights') return { name: 'insights' };
  if (p.startsWith('/insights/')) return { name: 'article', slug: p.slice('/insights/'.length) };
  if (p === '/contact') return { name: 'contact' };
  if (p === '/about') return { name: 'about' };
  if (p === '/') return { name: 'home' };
  return { name: 'not-found' };
}

export function legacyHashToPath(hash) {
  const h = (hash || '').replace(/^#/, '').trim();
  if (!h) return null;
  if (h === 'admin') return '/admin';
  if (h.startsWith('work/')) return '/work/' + h.slice('work/'.length);
  if (h === 'home') return '/';
  if (['about','services','work','insights','contact'].includes(h)) return '/' + h;
  if (['process','testimonials'].includes(h)) return '/';
  return null;
}
