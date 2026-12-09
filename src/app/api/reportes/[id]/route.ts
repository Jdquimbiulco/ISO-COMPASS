import { EvaluationData, getEvaluationResults, getEvaluationUser } from '@/services/evaluation.service';
import { ReportsService } from '@/services/reports.service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const user = await getEvaluationUser();
  if (!user) return Response.json({ error: 'Inicia sesión para descargar el reporte.' }, { status: 401 });

  const format = new URL(request.url).searchParams.get('formato');
  if (format !== 'pdf' && format !== 'csv') {
    return Response.json({ error: 'Selecciona PDF o CSV.' }, { status: 400 });
  }

  const evaluation = await EvaluationData.get(user, params.id);
  if (!evaluation) return Response.json({ error: 'Evaluación no disponible.' }, { status: 404 });

  const { compliance, gaps } = getEvaluationResults(evaluation);
  const filename = ['ISO-COMPASS', evaluation.standard.code, evaluation.id].join('-').replace(/[^A-Za-z0-9._-]/g, '_');
  const report = {
    organizationName: evaluation.organization.name,
    teamSize: evaluation.organization.teamSize,
    targetProfile: evaluation.organization.targetProfile,
    standardCode: evaluation.standard.code,
    standardTitle: evaluation.standard.title,
    evaluatorName: evaluation.evaluator.name,
    evaluationDate: new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'America/Guayaquil' }).format(evaluation.evaluationDate),
    results: compliance,
    gaps,
  };

  return new Response(format === 'pdf' ? ReportsService.pdf(report) : ReportsService.csv(report), {
    headers: {
      'Content-Type': format === 'pdf' ? 'application/pdf' : 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="' + filename + '.' + format + '"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
