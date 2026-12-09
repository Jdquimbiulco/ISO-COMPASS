import Link from 'next/link';
import { Search } from 'lucide-react';
import { StandardsService, accessLabels, standardGroups } from '@/services/standards.service';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

function searchText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default async function BibliotecaPage({ searchParams }: { searchParams: { q?: string | string[] } }) {
  const standards = await StandardsService.getAllStandards();
  const query = typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 120) : '';
  const terms = searchText(query).split(/\s+/).filter(Boolean);
  const groups = new Map<string, { title: string; entries: Array<(typeof standards)[number]> }>();
  for (const standard of standards) {
    const category = standardGroups[standard.category as keyof typeof standardGroups] ?? 'Otras normas';
    const haystack = searchText([
      standard.code, standard.title, standard.shortTitle, standard.familyName,
      standard.targetAudience, standard.purpose, standard.introduction, category,
    ].join(' '));
    if (!terms.every((term) => haystack.includes(term))) continue;
    const key = standard.familyCode + '-' + (standard.category === 'SPECIFICATIONS' ? 'FRAMEWORK' : standard.category);
    const group = groups.get(key);
    if (group) group.entries.push(standard);
    else groups.set(key, { title: standard.familyName + ' · ' + category, entries: [standard] });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <h1 className="text-3xl font-bold">Biblioteca de normas</h1>
      <form action="/biblioteca" role="search" className="space-y-2">
        <label htmlFor="q" className="block text-sm font-semibold">Buscar por palabra clave o código</label>
        <div className="flex flex-wrap items-center gap-3">
          <input id="q" name="q" type="search" defaultValue={query} maxLength={120} autoCapitalize="none" spellCheck={false}
            className="w-full rounded-md border bg-background px-3 py-2 sm:max-w-md" />
          <Button type="submit"><Search className="mr-2 h-4 w-4" aria-hidden="true" /> Buscar</Button>
          {query && <Link href="/biblioteca" className="underline">Limpiar búsqueda</Link>}
        </div>
      </form>
      {groups.size ? (
        <nav aria-labelledby="mapa-familias">
          <h2 id="mapa-familias" className="mb-3 text-xl font-semibold">Mapa de familias</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {Array.from(groups).map(([key, group]) => (
              <li key={key} className="rounded-xl border border-brand-200 p-4">
                <a href={'#' + encodeURIComponent(key)} className="font-semibold text-brand-800 underline dark:text-brand-200">{group.title}</a>
                <ul className="mt-2 flex flex-wrap gap-2" aria-label={group.title}>
                  {group.entries.map((entry) => (
                    <li key={entry.code}>
                      <Link aria-label={entry.code + ' ' + entry.shortTitle} className="inline-block rounded-md border px-2 py-1 text-sm hover:bg-brand-50 dark:hover:bg-gray-800" href={'/normas/' + encodeURIComponent(entry.code)}>{entry.code}</Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>
      ) : <p role="status">{query ? 'No encontramos normas para esa búsqueda.' : 'El catálogo aún está vacío.'}</p>}
      {Array.from(groups).map(([key, group]) => (
        <section id={key} key={key} className="scroll-mt-5">
          <h2 className="mb-3 text-xl font-semibold">{group.title}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.entries.map((entry) => (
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
    </div>
  );
}
