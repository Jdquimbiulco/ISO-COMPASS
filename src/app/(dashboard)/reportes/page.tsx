import Link from 'next/link';
import { FileSpreadsheet, FileText, Sheet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPercentage } from '@/core/report-builder';
import { EvaluationData, getEvaluationContext } from '@/services/evaluation.service';
import { ReportsService } from '@/services/reports.service';

export const dynamic = 'force-dynamic';

const dateFormat = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'America/Guayaquil' });

const DOWNLOADS = [
  {
    format: 'pdf',
    title: 'Reporte formal en PDF',
    description: 'Membrete de la ESPE, datos de la evaluación, resultado, cumplimiento por proceso, matriz de brechas y firmas.',
    icon: FileText,
  },
  {
    format: 'xlsx',
    title: 'Matriz en Excel',
    description: 'Libro con tres hojas: resumen, matriz de brechas y detalle de los ítems con responsables y observaciones.',
    icon: FileSpreadsheet,
  },
  {
    format: 'csv',
    title: 'Matriz de brechas en CSV',
    description: 'Archivo de texto UTF-8 compatible con Excel, hojas de cálculo y herramientas de análisis.',
    icon: Sheet,
  },
] as const;

export default async function ReportesPage({ searchParams }: { searchParams: { evaluacion?: string } }) {
  const heading = (
    <div>
      <h1 className="text-2xl font-bold">Reportes de resultados</h1>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Descarga el estado de cumplimiento y la matriz de brechas de una evaluación.
      </p>
    </div>
  );

  const context = await getEvaluationContext(searchParams.evaluacion);
  if (!context) {
    return (
      <div className="space-y-3">
        {heading}
        <p><Link href="/login" className="text-brand-700 underline dark:text-brand-300">Inicia sesión</Link> para descargar reportes.</p>
      </div>
    );
  }

  const { user, evaluations, evaluation, selected } = context;
  if (!evaluation) {
    return (
      <div className="space-y-3">
        {heading}
        <p>{selected ? 'Esta evaluación no está disponible.' : 'Todavía no hay evaluaciones para reportar.'}</p>
        <Link href="/evaluaciones" className="text-brand-700 underline dark:text-brand-300">Ir a evaluaciones</Link>
      </div>
    );
  }

  const report = ReportsService.buildReport(evaluation);
  const { compliance } = report;
  const graded = compliance.compliantCount + compliance.partiallyCompliantCount
    + compliance.nonCompliantCount + compliance.notApplicableCount;
  const highPriority = report.gaps.filter((gap) => gap.priority === 'ALTA').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {heading}
        <Link
          href={`/tablero?evaluacion=${encodeURIComponent(evaluation.id)}`}
          className="rounded border px-3 py-2 text-sm font-medium"
        >
          Ver tablero
        </Link>
      </div>

      {evaluations.length > 1 && (
        <nav aria-label="Elegir evaluación del reporte" className="flex flex-wrap gap-2">
          {evaluations.map((entry) => (
            <Link
              key={entry.id}
              href={`/reportes?evaluacion=${encodeURIComponent(entry.id)}`}
              aria-current={entry.id === evaluation.id ? 'page' : undefined}
              className="rounded border px-3 py-2 text-sm aria-[current=page]:border-brand-600 aria-[current=page]:bg-brand-50 dark:aria-[current=page]:bg-brand-950"
            >
              {entry.organization.name} · {entry.standard.shortTitle} · {dateFormat.format(entry.evaluationDate)}
            </Link>
          ))}
        </nav>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{evaluation.organization.name}</CardTitle>
          <CardDescription>
            ISO/IEC {evaluation.standard.code} · {evaluation.standard.shortTitle} · Evaluador: {report.evaluatorName} · {dateFormat.format(evaluation.evaluationDate)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-gray-600 dark:text-gray-400">Cumplimiento</dt>
              <dd className="text-2xl font-bold text-brand-700 dark:text-brand-300">{formatPercentage(compliance.percentage)}</dd>
            </div>
            <div>
              <dt className="text-gray-600 dark:text-gray-400">Estado</dt>
              <dd className="mt-1"><Badge>{compliance.statusLabel}</Badge></dd>
            </div>
            <div>
              <dt className="text-gray-600 dark:text-gray-400">Ítems evaluados</dt>
              <dd className="text-2xl font-bold">{graded} / {compliance.totalItems}</dd>
            </div>
            <div>
              <dt className="text-gray-600 dark:text-gray-400">Brechas</dt>
              <dd className="text-2xl font-bold">{report.gaps.length}</dd>
              <dd className="text-xs text-gray-600 dark:text-gray-400">{highPriority} de prioridad alta</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {DOWNLOADS.map(({ format, title, description, icon: Icon }) => (
          <Card key={format} className="flex flex-col">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <a
                href={`/api/reportes/${encodeURIComponent(evaluation.id)}?formato=${format}`}
                download
                className="inline-flex w-full items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Descargar {format.toUpperCase()}
              </a>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
