'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Compass,
  Filter,
  GitBranch,
  Layers,
  Lock,
  Unlock,
} from 'lucide-react';
import { StandardSummary } from '@/services/standards.service';
import { DOCUMENT_GROUPS, StandardCategoryKey } from '@/data/standard-relations';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface FamilyInteractiveMapProps {
  standards: StandardSummary[];
  activeCategory: StandardCategoryKey | 'ALL';
  onSelectCategory: (category: StandardCategoryKey | 'ALL') => void;
}

type MapMode = 'structure' | 'roadmap';

const CORE_ROADMAP_CODES = ['29110-5-1-1', '29110-5-1-2', '29110-5-1-3', '29110-5-1-4'];
const SPECIALIZED_ROADMAP_CODES = ['29110-5-4', '29110-5-3', '29110-5-6-1'];
const TRANSVERSAL_CODES = [
  '29110-1-1',
  '29110-1-2',
  '29110-2-1',
  '29110-4-1',
  '29110-3-1',
  '29110-3-2',
];

export function FamilyInteractiveMap({
  standards,
  activeCategory,
  onSelectCategory,
}: FamilyInteractiveMapProps) {
  const [mode, setMode] = useState<MapMode>('structure');

  const standardsByCode = Object.fromEntries(standards.map((s) => [s.code, s]));

  const handleGroupToggle = (category: StandardCategoryKey) => {
    onSelectCategory(activeCategory === category ? 'ALL' : category);
  };

  return (
    <section
      aria-labelledby="family-map-heading"
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <h2
              id="family-map-heading"
              className="text-lg font-bold text-gray-900 dark:text-gray-100"
            >
              Mapa Visual Interactivo de la Familia ISO/IEC 29110
            </h2>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Haz clic en cualquier norma para abrir su ficha técnica o selecciona un capítulo para
            filtrar el catálogo inferior.
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 p-1 gap-1 self-start"
          role="group"
          aria-label="Modo de visualización del mapa"
        >
          <button
            type="button"
            aria-pressed={mode === 'structure'}
            onClick={() => setMode('structure')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
              mode === 'structure'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Mapa por Capítulos (5 Grupos)
          </button>
          <button
            type="button"
            aria-pressed={mode === 'roadmap'}
            onClick={() => setMode('roadmap')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
              mode === 'roadmap'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
            )}
          >
            <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            Ruta Progresiva de Perfiles
          </button>
        </div>
      </div>

      <figure className="space-y-4">
        {mode === 'structure' ? (
          <div className="space-y-3">
            {DOCUMENT_GROUPS.map((group, groupIndex) => {
              const groupStandards = standards.filter((s) => s.category === group.category);
              const isSelected = activeCategory === group.category;

              return (
                <div key={group.category} className="space-y-2">
                  <div
                    className={cn(
                      'rounded-xl border-l-4 border p-4 transition-all',
                      group.accentClass,
                      isSelected
                        ? 'ring-2 ring-blue-600 border-blue-400 shadow-sm'
                        : 'border-gray-200 dark:border-gray-800'
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                              group.badgeClass
                            )}
                          >
                            {group.partRange}
                          </span>
                          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                            {group.chapterTitle}
                          </h3>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {group.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleGroupToggle(group.category)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                        )}
                      >
                        <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                        {isSelected ? 'Mostrando este capítulo' : 'Filtrar capítulo'}
                      </button>
                    </div>

                    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {groupStandards.map((std) => (
                        <li key={std.code}>
                          <Link
                            href={`/normas/${std.code}`}
                            className="group flex items-center justify-between gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2.5 text-left hover:border-blue-500 hover:shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
                                  {std.code}
                                </span>
                                <span className="text-[10px] text-gray-500">({std.edition})</span>
                              </div>
                              <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate group-hover:text-blue-700 dark:group-hover:text-blue-300">
                                {std.shortTitle}
                              </p>
                            </div>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold shrink-0',
                                std.accessType === 'FREE'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                              )}
                            >
                              {std.accessType === 'FREE' ? (
                                <>
                                  <Unlock className="h-3 w-3" aria-hidden="true" />
                                  Libre
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  ISO
                                </>
                              )}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {groupIndex < DOCUMENT_GROUPS.length - 1 && (
                    <div
                      className="flex justify-center text-gray-400 dark:text-gray-600"
                      aria-hidden="true"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Camino Progresivo de 4 Perfiles */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  Escalera Progresiva del Grupo de Perfiles Genéricos (Software)
                </h3>
                <Badge variant="success" className="text-[11px]">
                  Adopción incremental para VSEs (1–25 personas)
                </Badge>
              </div>
              <ol className="grid grid-cols-1 md:grid-cols-4 gap-3">
                {CORE_ROADMAP_CODES.map((code, idx) => {
                  const std = standardsByCode[code];
                  if (!std) return null;
                  return (
                    <li key={code} className="relative flex items-stretch gap-2">
                      <Link
                        href={`/normas/${std.code}`}
                        className="flex-1 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-gray-950 p-3.5 hover:border-blue-500 hover:shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                            Nivel {idx + 1}
                          </span>
                          <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                            {std.code}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                          {std.shortTitle}
                        </p>
                        <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                          {std.targetAudience}
                        </p>
                      </Link>
                      {idx < CORE_ROADMAP_CODES.length - 1 && (
                        <div
                          className="hidden md:flex items-center text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        >
                          <ArrowRight className="h-4 w-4 shrink-0" />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Extensiones Especializadas y Pilares Transversales */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  Guías Especializadas (Ágil, Servicios TI y Sistemas)
                </h3>
                <ul className="space-y-2">
                  {SPECIALIZED_ROADMAP_CODES.map((code) => {
                    const std = standardsByCode[code];
                    if (!std) return null;
                    return (
                      <li key={code}>
                        <Link
                          href={`/normas/${std.code}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-3 py-2.5 hover:border-blue-500 transition-all focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                        >
                          <div>
                            <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 mr-2">
                              {std.code}
                            </span>
                            <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                              {std.shortTitle}
                            </span>
                            <p className="text-[11px] text-gray-600 dark:text-gray-400">
                              {std.purpose}
                            </p>
                          </div>
                          <BookOpen className="h-4 w-4 text-gray-400 shrink-0" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-3">
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  Normas Fundacionales, Especificaciones y Auditoría
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TRANSVERSAL_CODES.map((code) => {
                    const std = standardsByCode[code];
                    if (!std) return null;
                    return (
                      <li key={code}>
                        <Link
                          href={`/normas/${std.code}`}
                          className="block rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-3 py-2 hover:border-blue-500 transition-all focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                        >
                          <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 block">
                            {std.code}
                          </span>
                          <span className="text-xs font-medium text-gray-800 dark:text-gray-200 line-clamp-1">
                            {std.shortTitle}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        )}

        <figcaption className="text-[11px] text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-gray-800">
          Figura 1. Estructura relacional de las 13 partes de la familia ISO/IEC 29110 (Partes 1 a
          5) y su ruta progresiva de adopción para VSEs (ISO/IEC, 2024a; Laporte, 2016).
        </figcaption>
      </figure>
    </section>
  );
}
