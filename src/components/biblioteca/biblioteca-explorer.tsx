'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { StandardSummary } from '@/services/standards.service';
import { DOCUMENT_GROUPS, StandardCategoryKey } from '@/data/standard-relations';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface BibliotecaExplorerProps {
  standards: StandardSummary[];
  activeCategory: StandardCategoryKey | 'ALL';
  onSelectCategory: (category: StandardCategoryKey | 'ALL') => void;
}

type AccessFilter = 'ALL' | 'FREE' | 'ISO_PAID' | 'INSTITUTIONAL';

const SUGGESTED_KEYWORDS = [
  'Perfil Básico',
  'Ágil',
  'Vocabulario',
  'Certificación',
  'SLA',
  'Sistemas',
];

function normalizeQuery(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getAccessBadgeProps(accessType: StandardSummary['accessType']) {
  if (accessType === 'FREE') {
    return { variant: 'success' as const, label: 'Acceso Libre' };
  }
  if (accessType === 'INSTITUTIONAL') {
    return { variant: 'default' as const, label: 'Institucional' };
  }
  return { variant: 'secondary' as const, label: 'Catálogo ISO' };
}

export function BibliotecaExplorer({
  standards,
  activeCategory,
  onSelectCategory,
}: BibliotecaExplorerProps) {
  const [query, setQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState<AccessFilter>('ALL');

  const normalizedQuery = normalizeQuery(query);

  const filteredStandards = useMemo(() => {
    return standards.filter((std) => {
      if (activeCategory !== 'ALL' && std.category !== activeCategory) {
        return false;
      }
      if (accessFilter !== 'ALL' && std.accessType !== accessFilter) {
        return false;
      }
      if (normalizedQuery) {
        const terms = normalizedQuery.split(/\s+/).filter(Boolean);
        return terms.every((term) => std.searchText.includes(term));
      }
      return true;
    });
  }, [standards, activeCategory, accessFilter, normalizedQuery]);

  const groupedChapters = useMemo(() => {
    return DOCUMENT_GROUPS.map((group) => ({
      group,
      items: filteredStandards.filter((s) => s.category === group.category),
    })).filter((entry) => entry.items.length > 0);
  }, [filteredStandards]);

  const hasActiveFilters =
    normalizedQuery.length > 0 || activeCategory !== 'ALL' || accessFilter !== 'ALL';

  const resetFilters = () => {
    setQuery('');
    onSelectCategory('ALL');
    setAccessFilter('ALL');
  };

  return (
    <div className="space-y-6">
      {/* Buscador por Palabra Clave + Navegación por Capítulos (M1) */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 shadow-sm space-y-4">
        <search>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="space-y-4"
            aria-label="Buscador y filtros de la biblioteca"
          >
            <div className="flex flex-col md:flex-row gap-3 md:items-end">
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="biblioteca-keyword-search"
                  className="block text-sm font-semibold text-gray-800 dark:text-gray-200"
                >
                  Buscador por palabra clave (código, norma, perfil, proceso o evidencia)
                </label>
                <div className="relative">
                  <Search
                    className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="biblioteca-keyword-search"
                    name="q"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="search"
                    placeholder="Ej: 29110-5-1-2, Perfil Básico, ágil, vocabulario, SLA, auditoría..."
                    aria-describedby="biblioteca-search-hint"
                    className="w-full min-h-[44px] pl-9 pr-10 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-1"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-500 hover:text-gray-800 hover:bg-gray-200/70 dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-blue-600"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p id="biblioteca-search-hint" className="text-xs text-gray-500 dark:text-gray-400">
                  Filtra en tiempo real por código ISO, título, audiencia, propósito o ítems de
                  verificación.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  Acceso:
                </span>
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: 'FREE', label: 'Acceso Libre' },
                    { id: 'ISO_PAID', label: 'Catálogo ISO' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={accessFilter === option.id}
                    onClick={() => setAccessFilter(option.id)}
                    className={cn(
                      'px-3 py-2 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
                      accessFilter === option.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Palabras clave sugeridas */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">Búsquedas rápidas:</span>
              {SUGGESTED_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setQuery(kw)}
                  className="px-2.5 py-1 rounded-full text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-blue-100 hover:text-blue-800 dark:hover:bg-blue-900/40 dark:hover:text-blue-200 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-1"
                >
                  {kw}
                </button>
              ))}
            </div>
          </form>
        </search>

        {/* Índice General / Navegación por Capítulos */}
        <nav aria-label="Índice general por capítulos" className="pt-3 border-t border-gray-100 dark:border-gray-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-400 mr-1">
              <BookOpen className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              Capítulos:
            </span>
            <button
              type="button"
              aria-pressed={activeCategory === 'ALL'}
              onClick={() => onSelectCategory('ALL')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
                activeCategory === 'ALL'
                  ? 'bg-gray-900 text-white border-gray-900 dark:bg-gray-100 dark:text-gray-900'
                  : 'bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
              )}
            >
              Índice Completo ({standards.length})
            </button>
            {DOCUMENT_GROUPS.map((group) => {
              const count = standards.filter((s) => s.category === group.category).length;
              const isSelected = activeCategory === group.category;
              return (
                <button
                  key={group.category}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectCategory(group.category)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                  )}
                >
                  Cap. {group.chapterNumber}: {group.shortLabel} ({count})
                </button>
              );
            })}
          </div>
        </nav>

        {/* Estado de resultados accesible */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
          <p
            role="status"
            aria-live="polite"
            className="text-xs font-medium text-gray-600 dark:text-gray-400"
          >
            Mostrando <span className="font-bold text-gray-900 dark:text-gray-100">{filteredStandards.length}</span>{' '}
            de {standards.length} partes de la familia ISO/IEC 29110.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restablecer filtros
            </button>
          )}
        </div>
      </div>

      {/* Contenido agrupado como Libro Digital por Capítulos */}
      {groupedChapters.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
            No se encontraron normas para «{query}»
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Prueba buscando por código (ej. 29110-5-1-2), perfil (Entrada, Básico, Intermedio,
            Avanzado) o limpia los filtros activos.
          </p>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
              Mostrar todas las normas
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-8">
          {groupedChapters.map(({ group, items }) => (
            <section key={group.category} aria-labelledby={`chapter-${group.category}`} className="space-y-4">
              <div className={cn('rounded-xl border-l-4 p-4 border border-gray-200 dark:border-gray-800', group.accentClass)}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold', group.badgeClass)}>
                        {group.partRange}
                      </span>
                      <h2
                        id={`chapter-${group.category}`}
                        className="text-lg font-bold text-gray-900 dark:text-gray-100"
                      >
                        {group.chapterTitle}
                      </h2>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {group.description}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {items.length} {items.length === 1 ? 'norma' : 'normas'}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((std) => {
                  const accessBadge = getAccessBadgeProps(std.accessType);
                  return (
                    <Card
                      key={std.code}
                      className="flex flex-col justify-between hover:shadow-md transition-shadow"
                    >
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <Badge
                            variant="outline"
                            className="font-mono text-xs font-semibold bg-gray-50 dark:bg-gray-900"
                          >
                            {std.code}
                          </Badge>
                          <Badge variant={accessBadge.variant} className="text-[10px]">
                            {accessBadge.label}
                          </Badge>
                        </div>
                        <CardTitle className="text-base leading-snug">{std.shortTitle}</CardTitle>
                        <CardDescription className="text-xs line-clamp-2 mt-1">
                          {std.title}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="pt-0 space-y-4">
                        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1.5 bg-gray-50 dark:bg-gray-900 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
                          <p>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              Edición:
                            </span>{' '}
                            {std.edition}
                          </p>
                          <p className="line-clamp-2">
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              Audiencia:
                            </span>{' '}
                            {std.targetAudience}
                          </p>
                          <p>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              Checklist:
                            </span>{' '}
                            {std.sectionCount}{' '}
                            {std.sectionCount === 1 ? 'apartado' : 'apartados'} · {std.itemCount}{' '}
                            ítems
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link href={`/normas/${std.code}`} className="flex-1">
                            <Button variant="default" size="sm" className="w-full text-xs">
                              Ver Ficha Técnica{' '}
                              <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </Link>
                          {std.officialUrl && (
                            <a
                              href={std.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Consultar fuente oficial ISO de la norma ${std.code} (${accessBadge.label})`}
                              className="inline-flex items-center justify-center h-8 px-2.5 rounded-md border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                            >
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Recordatorio breve de integridad de fuentes */}
      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 bg-gray-100/80 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3">
        <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" aria-hidden="true" />
        <p>
          Las introducciones de la biblioteca han sido redactadas mediante paráfrasis técnica propia
          con citas APA 7 y enlaces verificados al catálogo oficial de ISO.
        </p>
      </div>
    </div>
  );
}
