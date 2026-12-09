import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { MAX_EVIDENCE_BYTES } from '@/core/types';
import { sameOrigin } from '@/lib/same-origin';
import { EvaluationError, EvaluationData, getEvaluationUser } from '@/services/evaluation.service';

const nonEmptyCode = (field: string, maxLength: number) =>
  z.string({ required_error: field, invalid_type_error: field }).trim().min(1, field).max(maxLength, field);

const createEvaluation = z.object({
  standardCode: nonEmptyCode('Selecciona una norma válida.', 80),
  organization: z.unknown(),
}, { invalid_type_error: 'La solicitud de evaluación no es válida.' });

const existingOrganization = nonEmptyCode('Selecciona una organización válida.', 120);
const newOrganization = z.object({
  name: nonEmptyCode('Escribe un nombre de organización de hasta 160 caracteres.', 160),
  teamSize: z.number({
    required_error: 'Ingresa el tamaño del equipo.',
    invalid_type_error: 'Ingresa el tamaño del equipo como número.',
  }).int('El tamaño del equipo debe ser un número entero.').min(1, 'El equipo debe tener entre 1 y 25 integrantes.')
    .max(25, 'El equipo debe tener entre 1 y 25 integrantes.'),
  targetProfile: nonEmptyCode('Escribe un perfil objetivo de hasta 80 caracteres.', 80),
}, {
  required_error: 'Selecciona o registra una organización.',
  invalid_type_error: 'Selecciona o registra una organización.',
});

const saveResponse = z.object({
  evaluationId: nonEmptyCode('No se reconoció la evaluación.', 120),
  itemId: nonEmptyCode('No se reconoció el ítem de la evaluación.', 120),
  value: z.enum(['C', 'P', 'NC', 'NA'], { errorMap: () => ({ message: 'Selecciona una calificación válida.' }) }),
  observations: z.string().trim().max(2000, 'Las observaciones admiten hasta 2000 caracteres.').optional(),
  assignedRole: z.string().trim().max(120, 'El responsable admite hasta 120 caracteres.').optional(),
  evidenceUrl: z.string().trim().max(2048, 'El enlace admite hasta 2048 caracteres.')
    .url('Escribe un enlace completo.').regex(/^https?:\/\//i, 'El enlace debe empezar con http:// o https://.').optional(),
});

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) {
      return Response.json({ error: 'Origen de solicitud no permitido.' }, { status: 403 });
    }
    const user = await getEvaluationUser();
    if (!user) throw new EvaluationError('Inicia sesión para modificar una evaluación.', 401);
    if (user.role === 'CONSULTANT') throw new EvaluationError('Tu rol es de solo lectura.', 403);

    const contentType = request.headers.get('content-type') || '';
    if (contentType.startsWith('application/json')) {
      const { standardCode, organization } = createEvaluation.parse(await request.json());
      const selection = typeof organization === 'string'
        ? existingOrganization.parse(organization)
        : newOrganization.parse(organization);
      try {
        return Response.json(await EvaluationData.create(user, standardCode, selection), { status: 201 });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2003', 'P2025'].includes(error.code)) {
          return Response.json({ error: 'La norma o la organización seleccionada ya no está disponible.' }, { status: 404 });
        }
        throw error;
      }
    }

    if (!contentType.startsWith('multipart/form-data')) {
      throw new EvaluationError('El formato de la solicitud no es válido.', 415);
    }
    if (Number(request.headers.get('content-length')) > MAX_EVIDENCE_BYTES + 16384) {
      throw new EvaluationError('El archivo debe pesar 1 MB o menos.', 413);
    }

    const form = await request.formData();
    const { evidenceUrl, ...input } = saveResponse.parse({
      evaluationId: form.get('evaluationId'),
      itemId: form.get('itemId'),
      value: form.get('value'),
      observations: form.get('observations') ?? undefined,
      assignedRole: form.get('assignedRole') ?? undefined,
      evidenceUrl: form.get('evidenceUrl') || undefined,
    });
    const upload = form.get('evidenceFile');
    const file = upload && typeof upload !== 'string' && upload.size > 0 ? upload : null;
    if (file && evidenceUrl) throw new EvaluationError('Adjunta un archivo o un enlace por vez.', 400);
    if (file && file.size > MAX_EVIDENCE_BYTES) {
      throw new EvaluationError('El archivo debe pesar 1 MB o menos.', 413);
    }

    const evidence = file
      ? { type: 'FILE' as const, title: file.name.slice(0, 255), urlOrPath: `base64:${Buffer.from(await file.arrayBuffer()).toString('base64')}` }
      : evidenceUrl ? { type: 'LINK' as const, title: evidenceUrl, urlOrPath: evidenceUrl } : undefined;

    return Response.json(await EvaluationData.saveItemResponse(user, { ...input, evidence }));
  } catch (error) {
    if (error instanceof EvaluationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues[0].message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return Response.json({ error: 'La solicitud de evaluación no es válida.' }, { status: 400 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      return Response.json({ error: 'Otro cambio coincidió con el guardado. Inténtalo de nuevo.' }, { status: 409 });
    }
    console.error('Error al guardar la evaluación.', error);
    return Response.json({ error: 'No se guardaron los cambios. Inténtalo de nuevo.' }, { status: 500 });
  }
}
