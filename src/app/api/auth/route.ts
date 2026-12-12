import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthService, createSessionToken, SESSION_MAX_AGE } from '@/services/auth.service';
import { sameOrigin } from '@/lib/same-origin';

export const dynamic = 'force-dynamic';

const credentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(100),
});

export async function GET() {
  const user = await AuthService.getAuthenticatedSession();
  return NextResponse.json({ user, permissions: user ? AuthService.getPermissions(user.role) : null });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (body?.action === 'logout') {
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(AuthService.getCookieName());
    return response;
  }

  const input = credentials.safeParse(body);
  if (!input.success) {
    return NextResponse.json({ error: 'Ingresa tu correo y contraseña.' }, { status: 400 });
  }

  try {
    const user = await AuthService.authenticateUser(input.data.email, input.data.password);
    if (!user) return NextResponse.json({ error: 'Credenciales inválidas.' }, { status: 401 });

    const response = NextResponse.json({ ok: true, user, permissions: AuthService.getPermissions(user.role) });
    response.cookies.set(AuthService.getCookieName(), createSessionToken(user), {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: SESSION_MAX_AGE,
    });
    return response;
  } catch (error) {
    console.error('Error al autenticar la cuenta.', error);
    return NextResponse.json({ error: 'El servicio de acceso no está disponible.' }, { status: 503 });
  }
}
