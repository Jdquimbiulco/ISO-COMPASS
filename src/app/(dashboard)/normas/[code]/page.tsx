import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckSquare, ExternalLink, Lock } from 'lucide-react';
import { AuthService } from '@/services/auth.service';
import { StandardsService, accessLabels } from '@/services/standards.service';

export const dynamic = 'force-dynamic';

export default async function NormaPage({ params }: { params: { code: string } }) {
  const [norma, user] = await Promise.all([
    StandardsService.getStandardByCode(params.code),
    AuthService.getAuthenticatedSession(),
  ]);
  if (!norma) notFound();

  const links = norma.sources.filter((source) => /^https?:\/\//i.test(source.url));
  const evaluationUrl = '/evaluaciones?norma=' + encodeURIComponent(norma.code) + '#checklist';
  const evaluateHref = user ? evaluationUrl : '/login?next=' + encodeURIComponent(evaluationUrl);

  return (
    <article className="mx-auto max-w-5xl space-y-7">
      <Link href="/biblioteca" className="inline-flex items-center gap-2 text-sm underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Biblioteca
      </Link>
      <div className="space-y-3 rounded-xl border bg-card p-5">
        <p className="text-sm font-semibold text-brand-800 dark:text-brand-200">{norma.family.name} · {norma.code} · Edición {norma.edition}</p>
        <h1 className="text-2xl font-bold">{norma.title}</h1>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="font-semibold">Audiencia</dt><dd>{norma.targetAudience}</dd></div>
          {norma.profiles && <div><dt className="font-semibold">Perfiles relacionados</dt><dd>{norma.profiles}</dd></div>}
        </dl>
        <div className="flex flex-wrap items-center gap-4">
          {links.length > 0 && (
            <a href={links[0].url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold underline">
              Consultar documento oficial <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only"> (abre en otra pestaña)</span>
            </a>
          )}
          <span className="text-sm">{accessLabels[norma.accessType]}</span>
          <Link href={evaluateHref} className="inline-flex items-center gap-2 rounded-md bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">
            {user ? <CheckSquare className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
            Evaluar esta norma
          </Link>
        </div>
        <p className="text-sm text-gray-700 dark:text-gray-300">Consulta y obtén el documento en su fuente autorizada. ISO-COMPASS presenta una síntesis para uso académico.</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Propósito y contenido</h2>
        <p className="font-medium">{norma.purpose}</p>
        <p>{norma.introduction}</p>
        {norma.mainContent && <p>{norma.mainContent}</p>}
        <h3 className="font-semibold">Fuentes consultadas</h3>
        <ul className="list-inside list-disc space-y-1">
          {links.map(({ label, url }) => <li key={url}><a className="underline" href={url} target="_blank" rel="noopener noreferrer">{label}<span className="sr-only"> (abre en otra pestaña)</span></a></li>)}
        </ul>
        {norma.related.length > 0 && (
          <div className="space-y-1">
            <h3 className="font-semibold">Normas vinculadas</h3>
            <ul className="flex flex-wrap gap-3">
              {norma.related.map((code) => <li key={code}><Link className="underline" href={'/normas/' + encodeURIComponent(code)}>{code}</Link></li>)}
            </ul>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Apartados del checklist</h2>
        {norma.sections.map((section) => (
          <details key={section.code} className="rounded-lg border px-4 py-3">
            <summary className="cursor-pointer font-medium">{section.code} · {section.name} ({section.items.length})</summary>
            <ul className="mt-3 divide-y">
              {section.items.map((item) => (
                <li key={item.code} className="space-y-1 py-3 text-sm">
                  <p><strong>{item.code}</strong> · {item.statement}</p>
                  <p className="text-gray-700 dark:text-gray-300">{item.expectedDeliverable} · {item.targetRole}</p>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>
    </article>
  );
}
