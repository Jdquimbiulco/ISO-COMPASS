import Link from 'next/link';
import { redirect } from 'next/navigation';
import { loginRequiredUrl } from '@/lib/access';
import { FileSpreadsheet, FileText, Sheet } from 'lucide-react';
import { EvaluationData, getEvaluationUser } from '@/services/evaluation.service';

export const dynamic = 'force-dynamic';

const date = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'America/Guayaquil' });

const FORMATS = [
  { format: 'pdf', label: 'PDF', icon: FileText },
  { format: 'xlsx', label: 'Excel', icon: Sheet },
  { format: 'csv', label: 'CSV', icon: FileSpreadsheet },
] as const;

const STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: 'No iniciado',
  INITIAL: 'En inicio',
  IN_PROGRESS: 'En progreso',
  NEARLY_CONFORMANT: 'Casi conforme',
  CONFORMANT: 'Conforme',
};

/** M6. Reportes: exporta el estado de cada evaluación con fecha y responsable (RF-13). */
export default async function ReportesPage() {
  const user = await getEvaluationUser();
  if (!user) redirect(loginRequiredUrl('/reportes'));
  const evaluations = await EvaluationData.list(user);

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Reportes de evaluación</h1>
        <p className="text-sm text-gray-700 dark:text-gray-300">
          Cada reporte incluye el resumen, la matriz de brechas con acciones de mejora y el detalle por ítem con
          responsable y fecha. El PDF lleva el membrete de la ESPE; Excel y CSV se abren en cualquier hoja de cálculo.
        </p>
      </div>
      {!evaluations.length ? <p>Aún no hay evaluaciones. <Link href="/evaluaciones" className="underline">Ir a evaluaciones</Link>.</p>
        : (
          <ul className="space-y-3">
            {evaluations.map((entry) => {
              const url = '/api/reportes/' + encodeURIComponent(entry.id) + '?formato=';
              const label = entry.organization.name + ' · ' + entry.standard.shortTitle + ' · ' + date.format(entry.evaluationDate);
              return (
                <li key={entry.id} className="space-y-3 rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-semibold">{label}</h2>
                    <p className="text-sm">
                      <strong>{entry.compliancePercentage}%</strong> · {STATUS_LABELS[entry.status] ?? entry.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    {FORMATS.map(({ format, label: formatLabel, icon: Icon }) => (
                      <a key={format} href={url + format} className="inline-flex items-center gap-2 underline" aria-label={`Descargar ${formatLabel} de ${label}`}>
                        <Icon className="h-4 w-4" aria-hidden="true" /> Descargar {formatLabel}
                      </a>
                    ))}
                    <Link className="underline" href={'/tablero?evaluacion=' + encodeURIComponent(entry.id)}>Ver tablero</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
    </section>
  );
}
