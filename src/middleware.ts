import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, loginRequiredUrl } from '@/lib/access';

/**
 * Sin cookie de sesión, las secciones protegidas redirigen a la biblioteca con el aviso de inicio de sesión.
 * La firma de la cookie la valida cada página en el servidor; esto solo evita renderizar en vano.
 */
export function middleware(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE_NAME)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(loginRequiredUrl(pathname + search), request.url));
}

export const config = {
  matcher: ['/evaluaciones/:path*', '/tablero/:path*', '/reportes/:path*', '/admin/:path*'],
};
