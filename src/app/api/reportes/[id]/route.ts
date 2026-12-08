import { reportFileName } from '@/core/report-builder';
import { getRolePermissions } from '@/core/rbac';
import { EvaluationData, getEvaluationUser } from '@/services/evaluation.service';
import { REPORT_CONTENT_TYPES, ReportFormat, ReportsService } from '@/services/reports.service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FORMATS = new Set<ReportFormat>(['pdf', 'xlsx', 'csv']);

/**
 * M6 · RF-13: descarga del reporte de una evaluación.
 * GET /api/reportes/{id}?formato=pdf|xlsx|csv
 * Respeta la visibilidad por rol: el evaluador solo descarga sus evaluaciones.
 */
export async function GET(request: Request, { params }: { params: { id: string } }) {
  const format = (new URL(request.url).searchParams.get('formato') ?? 'pdf') as ReportFormat;
  if (!FORMATS.has(format)) {
    return new Response('Formato no admitido. Usa pdf, xlsx o csv.', { status: 400 });
  }

  const user = await getEvaluationUser();
  if (!user) return new Response('Inicia sesión para descargar reportes.', { status: 401 });
  if (!getRolePermissions(user.role).canReadLibraryAndReports) {
    return new Response('Tu rol no permite descargar reportes.', { status: 403 });
  }

  const evaluation = await EvaluationData.get(user, params.id);
  if (!evaluation) return new Response('Evaluación no disponible.', { status: 404 });

  const report = ReportsService.buildReport(evaluation);
  const body = ReportsService.generate(report, format);
  return new Response(body, {
    headers: {
      'Content-Type': REPORT_CONTENT_TYPES[format],
      'Content-Disposition': `attachment; filename="${reportFileName(report, format)}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
