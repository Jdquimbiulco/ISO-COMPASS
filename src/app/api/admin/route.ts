import { Prisma } from '@prisma/client';
import { AuthService } from '@/services/auth.service';
import { AdminService, AdminError, adminMutation } from '@/services/admin.service';
import { sameOrigin } from '@/lib/same-origin';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Origen no permitido.' }, { status: 403 });

  try {
    const user = await AuthService.getAuthenticatedSession();
    if (!user) return Response.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
    if (!AuthService.getPermissions(user.role).canManageFamiliesAndStandards) {
      return Response.json({ error: 'Se requiere una cuenta administradora.' }, { status: 403 });
    }

    const input = adminMutation.safeParse(await request.json().catch(() => null));
    if (!input.success) return Response.json({ error: 'Revisa los campos ingresados. Usa un código con letras, números, puntos o guiones.' }, { status: 400 });

    await AdminService.mutate(input.data, user.id);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AdminError) return Response.json({ error: error.message }, { status: 409 });
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') return Response.json({ error: 'El registro solicitado ya no existe.' }, { status: 404 });
      if (error.code === 'P2002') return Response.json({ error: 'El código o el correo ya existe.' }, { status: 409 });
      if (error.code === 'P2003' || error.code === 'P2014') return Response.json({ error: 'El registro está vinculado a otros datos.' }, { status: 409 });
      if (error.code === 'P2034') return Response.json({ error: 'Hubo otro cambio concurrente. Recarga e inténtalo de nuevo.' }, { status: 409 });
    }
    console.error('Error en Administración.', error);
    return Response.json({ error: 'No se pudo guardar el cambio.' }, { status: 500 });
  }
}
