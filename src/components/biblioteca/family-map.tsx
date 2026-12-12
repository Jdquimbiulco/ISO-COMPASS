'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, GitBranch, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CHAPTERS,
  FOUNDATION_PARTS,
  PROFILE_ROADMAP,
  SPECIALIZED_GUIDES,
  chapterAnchor,
} from '@/data/standard-chapters';

export interface MapStandard {
  code: string;
  shortTitle: string;
  edition: string;
  category: string;
  accessType: string;
  targetAudience: string;
  familyCode: string;
}

type Mode = 'chapters' | 'roadmap';

const linkFocus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600';

function AccessTag({ accessType }: { accessType: string }) {
  const free = accessType === 'FREE';
  return (
    <span className={cn(
      'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold',
      free ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
    )}>
      {free ? 'Gratuito' : accessType === 'INSTITUTIONAL' ? 'Institucional' : 'Catálogo ISO'}
    </span>
  );
}

function StandardNode({ standard, className }: { standard: MapStandard; className?: string }) {
  return (
    <Link
      href={'/normas/' + encodeURIComponent(standard.code)}
      className={cn(
        'group flex items-center justify-between gap-2 rounded-lg border border-brand-100 bg-white px-3 py-2 text-left transition hover:border-brand-500 hover:shadow-sm dark:border-gray-700 dark:bg-gray-950',
        linkFocus, className,
      )}
    >
      <span className="min-w-0">
        <span className="block font-mono text-xs font-bold text-brand-800 dark:text-brand-200">
          {standard.code} <span className="font-sans font-normal text-gray-600 dark:text-gray-400">({standard.edition})</span>
        </span>
        <span className="block truncate text-xs font-medium text-gray-900 group-hover:text-brand-800 dark:text-gray-100">
          {standard.shortTitle}
        </span>
      </span>
      <AccessTag accessType={standard.accessType} />
    </Link>
  );
}

/**
 * Mapa gráfico de la familia (RF-03). Cada nodo abre la ficha de su norma; cada capítulo
 * lleva a su sección del índice. Ofrece dos vistas: por capítulos y ruta progresiva de perfiles.
 */
export function FamilyMap({ standards, familyName }: { standards: MapStandard[]; familyName: string }) {
  const [mode, setMode] = useState<Mode>('chapters');
  const familyId = (standards[0]?.familyCode ?? 'familia').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const byCode = new Map(standards.map((standard) => [standard.code, standard]));
  const pick = (codes: string[]) => codes.flatMap((code) => byCode.get(code) ?? []);
  const chapters = CHAPTERS
    .map((chapter) => ({ ...chapter, entries: standards.filter((standard) => standard.category === chapter.category) }))
    .filter((chapter) => chapter.entries.length > 0);
  // La ruta de perfiles solo aplica a la familia ISO/IEC 29110.
  const hasRoadmap = pick(PROFILE_ROADMAP).length > 0;

  const modeButton = (value: Mode, label: string, Icon: typeof Layers) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors', linkFocus,
        mode === value ? 'bg-brand-700 text-white' : 'text-gray-800 hover:bg-brand-50 dark:text-gray-200 dark:hover:bg-gray-800'
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}
    </button>
  );

  return (
    <section aria-labelledby={'mapa-' + familyId} className="space-y-4 rounded-2xl border border-brand-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={'mapa-' + familyId} className="text-xl font-semibold">Mapa · {familyName}</h2>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Pulsa una norma para abrir su ficha o un capítulo para ir a su sección.
          </p>
        </div>
        {hasRoadmap && (
          <div role="group" aria-label="Vista del mapa" className="inline-flex gap-1 rounded-lg border border-brand-100 p-1 dark:border-gray-700">
            {modeButton('chapters', 'Por capítulos', Layers)}
            {modeButton('roadmap', 'Ruta de perfiles', GitBranch)}
          </div>
        )}
      </div>

      <figure className="space-y-3">
        {mode === 'chapters' || !hasRoadmap ? (
          <ol className="space-y-2">
            {chapters.map((chapter, index) => (
              <li key={chapter.category} className="space-y-2">
                <div className="rounded-xl border border-l-4 border-brand-100 border-l-brand-600 bg-brand-50/40 p-4 dark:border-gray-800 dark:border-l-brand-400 dark:bg-gray-950">
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <a
                      href={'#' + chapterAnchor(chapter.entries[0].familyCode, chapter.category)}
                      className={cn('text-sm font-bold text-gray-950 underline-offset-4 hover:underline dark:text-gray-100', linkFocus)}
                    >
                      Capítulo {chapter.number}. {chapter.title}
                    </a>
                    <span className="text-xs text-gray-700 dark:text-gray-300">{chapter.audience}</span>
                  </div>
                  <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {chapter.entries.map((standard) => (
                      <li key={standard.code}><StandardNode standard={standard} /></li>
                    ))}
                  </ul>
                </div>
                {index < chapters.length - 1 && (
                  <div className="flex justify-center text-brand-300 dark:text-gray-600" aria-hidden="true">
                    <ArrowDown className="h-4 w-4" />
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border border-brand-100 bg-brand-50/40 p-4 dark:border-gray-800 dark:bg-gray-950">
              <h3 className="text-sm font-bold">Perfiles genéricos de software: adopción progresiva</h3>
              <ol className="grid gap-3 md:grid-cols-4">
                {pick(PROFILE_ROADMAP).map((standard, index, list) => (
                  <li key={standard.code} className="flex items-stretch gap-2">
                    <div className="flex-1 space-y-1">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-brand-800 dark:text-brand-200">Nivel {index + 1}</span>
                      <StandardNode standard={standard} />
                    </div>
                    {index < list.length - 1 && (
                      <ArrowRight className="hidden h-4 w-4 shrink-0 self-center text-brand-500 md:block" aria-hidden="true" />
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-brand-100 p-4 dark:border-gray-800">
                <h3 className="text-sm font-bold">Guías especializadas: ágil, servicios TI y sistemas</h3>
                <ul className="space-y-2">
                  {pick(SPECIALIZED_GUIDES).map((standard) => <li key={standard.code}><StandardNode standard={standard} /></li>)}
                </ul>
              </div>
              <div className="space-y-2 rounded-xl border border-brand-100 p-4 dark:border-gray-800">
                <h3 className="text-sm font-bold">Normas base: visión, marco, especificación y evaluación</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {pick(FOUNDATION_PARTS).map((standard) => <li key={standard.code}><StandardNode standard={standard} /></li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
        <figcaption className="border-t border-brand-100 pt-2 text-xs text-gray-700 dark:border-gray-800 dark:text-gray-300">
          {hasRoadmap
            ? <>Estructura de la {familyName} por tipo de documento y ruta progresiva de perfiles para VSE (ISO/IEC, 2024a; Laporte, 2016).</>
            : <>Estructura de la {familyName} por tipo de documento.</>}
        </figcaption>
      </figure>
    </section>
  );
}
