import Link from 'next/link';
import { BookOpen, Search } from 'lucide-react';
import { StandardsService, accessLabels } from '@/services/standards.service';
import { CHAPTERS, chapterAnchor, chapterFor } from '@/data/standard-chapters';
import { FamilyMap } from '@/components/biblioteca/family-map';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

function searchText(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * M1. Biblioteca: índice general por capítulos (RF-01), buscador por palabra clave
 * y mapa gráfico de la familia (RF-03). Cada familia registrada desde Administración
 * aparece con sus propios capítulos sin cambiar el código.
 */
export default async function BibliotecaPage({ searchParams }: { searchParams: { q?: string | string[] } }) {
  const standards = await StandardsService.getAllStandards();
  const query = typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 120) : '';
  const terms = searchText(query).split(/\s+/).filter(Boolean);

  type Entry = (typeof standards)[number];
  const families = new Map<string, { code: string; name: string; entries: Entry[] }>();
  for (const standard of standards) {
    const family = families.get(standard.familyCode);
    if (family) family.entries.push(standard);
    else families.set(standard.familyCode, { code: standard.familyCode, name: standard.familyName, entries: [standard as Entry] });
  }

  const sections = Array.from(families.values()).flatMap((family) => {
    const order = (category: string) => chapterFor(category)?.number ?? 99;
    const categories = Array.from(new Set(family.entries.map((entry) => entry.category))).sort((a, b) => order(a) - order(b));
    return categories.map((category) => {
      const chapter = chapterFor(category);
      const entries = family.entries.filter((entry) => entry.category === category && terms.every((term) => searchText([
        entry.code, entry.title, entry.shortTitle, entry.familyName, entry.targetAudience,
        entry.purpose, entry.introduction, chapter?.title ?? '',
      ].join(' ')).includes(term)));
      return {
        anchor: chapterAnchor(family.code, category),
        title: chapter ? `Capítulo ${chapter.number}. ${chapter.title}` : 'Otras normas',
        description: chapter?.description,
        familyName: family.name,
        total: family.entries.filter((entry) => entry.category === category).length,
        entries,
      };
    });
  });
  const results = sections.reduce((total, section) => total + section.entries.length, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-brand-800 dark:text-brand-200">
          <BookOpen className="h-4 w-4" aria-hidden="true" /> M1 · Biblioteca digital
        </p>
        <h1 className="text-3xl font-bold">Biblioteca de normas</h1>
        <p className="text-sm text-gray-700 dark:text-gray-300">
          {standards.length} partes organizadas por capítulos. Cada ficha incluye propósito, audiencia, edición,
          fuentes y su lista de verificación.
        </p>
      </header>

      <form action="/biblioteca" role="search" className="space-y-2">
        <label htmlFor="q" className="block text-sm font-semibold">Buscar por palabra clave o código</label>
        <div className="flex flex-wrap items-center gap-3">
          <input id="q" name="q" type="search" defaultValue={query} maxLength={120} autoCapitalize="none" spellCheck={false}
            placeholder="Ej.: ágil, certificación, 5-1-2"
            className="w-full rounded-md border bg-background px-3 py-2 sm:max-w-md" />
          <Button type="submit"><Search className="mr-2 h-4 w-4" aria-hidden="true" /> Buscar</Button>
          {query && <Link href="/biblioteca" className="underline">Limpiar búsqueda</Link>}
        </div>
        {query && <p role="status" className="text-sm">{results} {results === 1 ? 'resultado' : 'resultados'} para «{query}».</p>}
      </form>

      {sections.length > 0 && (
        <nav aria-labelledby="indice-general" className="rounded-xl border border-brand-100 p-4 dark:border-gray-800">
          <h2 id="indice-general" className="mb-2 text-lg font-semibold">Índice general</h2>
          <ol className="grid gap-1 text-sm sm:grid-cols-2">
            {sections.map((section) => (
              <li key={section.anchor}>
                <a href={'#' + section.anchor} className="underline-offset-4 hover:underline">
                  {section.title}
                </a>{' '}
                <span className="text-gray-700 dark:text-gray-300">
                  ({query ? `${section.entries.length} de ${section.total}` : section.total})
                </span>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {!query && Array.from(families.values()).map((family) => (
        <FamilyMap
          key={family.code}
          familyName={family.name}
          standards={family.entries.map(({ code, shortTitle, edition, category, accessType, targetAudience, familyCode }) => ({
            code, shortTitle, edition, category, accessType, targetAudience, familyCode,
          }))}
        />
      ))}

      {!standards.length && <p role="status">El catálogo aún está vacío.</p>}
      {query && !results && <p role="status">No encontramos normas para esa búsqueda.</p>}

      {sections.filter((section) => section.entries.length > 0).map((section) => (
        <section id={section.anchor} key={section.anchor} aria-labelledby={section.anchor + '-titulo'} className="scroll-mt-5 space-y-3">
          <div>
            <h2 id={section.anchor + '-titulo'} className="text-xl font-semibold">{section.title}</h2>
            {section.description && <p className="text-sm text-gray-700 dark:text-gray-300">{section.description}</p>}
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {section.entries.map((entry) => (
              <li key={entry.code} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
                <p className="text-xs font-semibold text-brand-800 dark:text-brand-200">{entry.code} · {entry.edition}</p>
                <h3 className="font-semibold">{entry.shortTitle}</h3>
                <p className="grow text-sm text-gray-700 dark:text-gray-300">{entry.purpose}</p>
                <p className="text-sm">{accessLabels[entry.accessType]} · {entry.itemCount} ítems</p>
                <Link className="mt-2 font-semibold text-brand-800 underline underline-offset-4 dark:text-brand-200" href={'/normas/' + encodeURIComponent(entry.code)}>
                  Ver ficha <span className="sr-only">de {entry.shortTitle}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-xs text-gray-700 dark:text-gray-300">
        Los capítulos siguen la organización por audiencia de la serie: {CHAPTERS.map((chapter) => chapter.title.toLowerCase()).join('; ')}.
      </p>
    </div>
  );
}
