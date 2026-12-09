import type { UserRole } from '@/core/rbac';

const appPages = new Set(['/biblioteca', '/evaluaciones', '/tablero', '/reportes', '/admin']);
const localOrigin = 'http://iso-compass.local';

export function loginHref(path: string): string {
  return '/login?next=' + encodeURIComponent(path);
}

export function loginDestination(value: string | string[] | undefined, role: UserRole): string {
  const fallback = role === 'ADMIN' ? '/admin' : '/evaluaciones';
  if (typeof value !== 'string' || !value.startsWith('/') || value.length > 1024) return fallback;
  try {
    const route = new URL(value, localOrigin);
    if (route.origin !== localOrigin || !appPages.has(route.pathname)) return fallback;
    if (route.pathname === '/admin' && role !== 'ADMIN') return fallback;
    return route.pathname + route.search + route.hash;
  } catch {
    return fallback;
  }
}
