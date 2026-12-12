import { EvaluationData, buildEvaluationReport, getEvaluationUser } from '@/services/evaluation.service';
import { REPORT_CONTENT_TYPES, ReportsService, reportFileName, type ReportFormat } from '@/services/reports.service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FORMATS = Object.keys(REPORT_CONTENT_TYPES) as ReportFormat[];

/** M6 · RF-13: descarga el estado de una evaluación en PDF, Excel (xlsx) o CSV. */
export async function GET(request: Request, { params }: { params: { id: string } }) {
  const user = await getEvaluationUser();
  if (!user) return Response.json({ error: 'Inicia sesión para descargar el reporte.' }, { status: 401 });

  const format = new URL(request.url).searchParams.get('formato') as ReportFormat | null;
  if (!format || !FORMATS.includes(format)) {
    return Response.json({ error: 'Selecciona PDF, Excel (xlsx) o CSV.' }, { status: 400 });
  }

  const evaluation = await EvaluationData.get(user, params.id);
  if (!evaluation) return Response.json({ error: 'Evaluación no disponible.' }, { status: 404 });

  const report = buildEvaluationReport(evaluation);
  return new Response(ReportsService.generate(report, format), {
    headers: {
      'Content-Type': REPORT_CONTENT_TYPES[format],
      'Content-Disposition': 'attachment; filename="' + reportFileName(report, evaluation.id, format) + '"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
