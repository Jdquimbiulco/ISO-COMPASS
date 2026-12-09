import Link from 'next/link';
import { loginHref } from '@/lib/login-navigation';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { EvaluationData, getEvaluationUser } from '@/services/evaluation.service';

export const dynamic = 'force-dynamic';

const date = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'America/Guayaquil' });

export default async function ReportesPage() {
  const user = await getEvaluationUser();
  const evaluations = user ? await EvaluationData.list(user) : [];

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-2xl font-bold">Reportes de evaluación</h1>
      {!user ? <p><Link href={loginHref('/reportes')} className="underline">Inicia sesión</Link> para consultar tus reportes.</p>
        : !evaluations.length ? <p>Aún no hay evaluaciones. <Link href="/evaluaciones" className="underline">Ir a evaluaciones</Link>.</p>
        : (
          <ul className="space-y-3">
            {evaluations.map((entry) => {
              const url = '/api/reportes/' + encodeURIComponent(entry.id) + '?formato=';
              const label = entry.organization.name + ' · ' + entry.standard.shortTitle + ' · ' + date.format(entry.evaluationDate);
              return (
                <li key={entry.id} className="space-y-3 rounded-xl border bg-card p-4">
                  <h2 className="font-semibold">{label}</h2>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <a href={url + 'pdf'} className="inline-flex items-center gap-2 underline" aria-label={'Descargar PDF de ' + label}>
                      <FileText className="h-4 w-4" aria-hidden="true" /> Descargar PDF
                    </a>
                    <a href={url + 'csv'} className="inline-flex items-center gap-2 underline" aria-label={'Descargar CSV de ' + label}>
                      <FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Descargar CSV
                    </a>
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
