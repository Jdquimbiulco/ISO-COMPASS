/** Rutas que solo se abren con sesión iniciada. Sin sesión solo se consulta la biblioteca. */
export const PROTECTED_SECTIONS: Record<string, string> = {
  '/evaluaciones': 'Evaluaciones',
  '/tablero': 'Tablero',
  '/reportes': 'Reportes',
  '/admin': 'Administración',
};

export const SESSION_COOKIE_NAME = 'iso_compass_session';

export const LOGIN_REQUIRED_EVENT = 'iso-compass:login-required';

/** Acepta solo rutas internas para evitar redirecciones abiertas después del login. */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  return value;
}

export function sectionName(path: string): string | null {
  const base = '/' + (path.split(/[?#]/)[0].split('/')[1] ?? '');
  return PROTECTED_SECTIONS[base] ?? null;
}

/** Adonde se envía a quien abre una ruta protegida sin sesión: la biblioteca, con el aviso. */
export function loginRequiredUrl(destination: string): string {
  return `/biblioteca?acceso=requerido&destino=${encodeURIComponent(destination)}`;
}
