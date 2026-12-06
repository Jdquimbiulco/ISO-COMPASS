import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Building,
  CheckSquare,
  Download,
  ExternalLink,
  FileCheck2,
  GitMerge,
  Globe,
  Layers,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { StandardsService } from '@/services/standards.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface StandardDetailPageProps {
  params: {
    code: string;
  };
}

// Pre-genera las 13 páginas de las normas para carga instantánea (RNF-04)
export async function generateStaticParams() {
  const standards = await StandardsService.getAllStandards();
  return standards.map((std) => ({
    code: std.code,
  }));
}

function getAccessConfig(accessType: string) {
  switch (accessType) {
    case 'FREE':
      return {
        badgeVariant: 'success' as const,
        badgeLabel: 'Acceso Gratuito (ISO Libre)',
        buttonLabel: 'Descargar o Consultar Norma (Gratuito)',
        buttonHint: 'Acceso gratuito oficial vía catálogo ISO Webstore / OBP',
        isFree: true,
        isInstitutional: false,
      };
    case 'INSTITUTIONAL':
      return {
        badgeVariant: 'default' as const,
        badgeLabel: 'Copia Institucional Autorizada',
        buttonLabel: 'Consultar Copia Institucional Autorizada',
        buttonHint: 'Acceso institucional bajo licencia o convenio universitario ESPE',
        isFree: false,
        isInstitutional: true,
      };
    case 'ISO_PAID':
    default:
      return {
        badgeVariant: 'secondary' as const,
        badgeLabel: 'Catálogo Oficial de Pago ISO',
        buttonLabel: 'Consultar Ficha Oficial en Catálogo ISO',
        buttonHint: 'Documento de pago protegido — Enlace oficial al catálogo de ISO',
        isFree: false,
        isInstitutional: false,
      };
  }
}

export default async function StandardDetailPage({ params }: StandardDetailPageProps) {
  const standard = await StandardsService.getStandardByCode(params.code);

  if (!standard) {
    notFound();
  }

  const access = getAccessConfig(standard.accessType);
  const totalItems = standard.sections.reduce(
    (acc: number, sec: any) => acc + sec.items.length,
    0
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Navegación superior / Breadcrumb */}
      <nav aria-label="Ruta de navegación de la ficha" className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/biblioteca">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al catálogo y mapa de normas
          </Button>
        </Link>

        {standard.group && (
          <Badge variant="outline" className="text-xs">
            {standard.group.chapterTitle}
          </Badge>
        )}
      </nav>

      {/* M2 & M3. Cabecera de la Ficha Técnica y Acceso Oficial */}
      <section
        aria-labelledby="standard-title"
        className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-base font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 px-3 py-1 rounded-md">
                ISO/IEC {standard.code}
              </span>
              <Badge variant="outline">Edición {standard.edition}</Badge>
              <Badge variant={access.badgeVariant}>{access.badgeLabel}</Badge>
            </div>

            <h1
              id="standard-title"
              className="text-2xl font-bold text-gray-900 dark:text-gray-100 leading-snug"
            >
              {standard.title}
            </h1>
          </div>

          {/* M3. Botón de Descarga / Consulta Oficial + Tipo de Acceso Explícito */}
          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0 bg-gray-50 dark:bg-gray-950 p-3.5 rounded-xl border border-gray-200 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={standard.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 rounded-md"
              >
                <Button
                  variant={access.isFree ? 'default' : 'outline'}
                  size="sm"
                  className={
                    access.isFree
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : undefined
                  }
                >
                  {access.isFree ? (
                    <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                  ) : access.isInstitutional ? (
                    <Building className="mr-2 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {access.buttonLabel}
                </Button>
              </a>

              <a
                href="https://www.iso.org/obp"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir plataforma ISO Online Browsing Platform (OBP) en una nueva pestaña"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                ISO OBP
              </a>
            </div>

            <p className="text-[11px] font-medium text-gray-600 dark:text-gray-400">
              {access.buttonHint}
            </p>
          </div>
        </div>

        {/* Nota de Derechos de Autor (Sección 4.7 de la Guía) */}
        <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 p-3.5 rounded-xl text-xs text-amber-900 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <div className="space-y-1">
            <p>
              <strong>Aviso de Derechos de Autor (Propiedad Intelectual ISO/IEC):</strong> Las normas
              de la familia ISO/IEC 29110 están protegidas por copyright. Este sistema{' '}
              <strong>no almacena ni redistribuye copias de documentos de pago</strong>; redirige
              exclusivamente a la ficha oficial de ISO, a copias institucionales autorizadas o al
              catálogo oficial de acceso libre (ISO Webstore / Publicly Available Standards).
            </p>
            {standard.accessNote && (
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                <strong>Estado verificado:</strong> {standard.accessNote}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* M2. Metadatos Clave: Audiencia, Perfiles Relacionados y Resumen Estructural */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" aria-hidden="true" />
              Audiencia Objetivo y Perfiles Relacionados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">
                Audiencia Principal
              </p>
              <p className="text-gray-800 dark:text-gray-200 leading-relaxed">
                {standard.targetAudience}
              </p>
            </div>

            {standard.relatedProfiles.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Perfiles Relacionados
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {standard.relatedProfiles.map((profile: string) => (
                    <Badge key={profile} variant="outline" className="text-xs">
                      {profile}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-600" aria-hidden="true" />
              Contenido Principal de la Parte
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {standard.mainContentTopics.length > 0 ? (
              <ul className="space-y-2 text-xs text-gray-700 dark:text-gray-300 list-disc pl-4">
                {standard.mainContentTopics.map((topic: string) => (
                  <li key={topic} className="leading-relaxed">
                    {topic}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-gray-600 dark:text-gray-400">{standard.purpose}</p>
            )}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 flex items-center gap-2">
              <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>
                {standard.sections.length}{' '}
                {standard.sections.length === 1 ? 'apartado evaluable' : 'apartados evaluables'} ·{' '}
                {totalItems} ítems en la lista de verificación base
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Propósito, Introducción en Paráfrasis Propia y Fuentes Consultadas (RF-02) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600" aria-hidden="true" />
            Propósito e Introducción (Paráfrasis Técnica)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          <p>
            <strong className="text-gray-900 dark:text-gray-100">Propósito:</strong>{' '}
            {standard.purpose}
          </p>
          <div className="bg-gray-50 dark:bg-gray-950 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
            <p>{standard.introduction}</p>
          </div>

          {standard.apaReferences.length > 0 && (
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <BookMarked className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                Fuentes Consultadas (Formato APA 7)
              </h2>
              <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
                {standard.apaReferences.map((ref: string) => (
                  <li key={ref} className="pl-4 -indent-4 leading-relaxed">
                    {ref}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Normas Vinculadas */}
      {standard.relatedStandards.length > 0 && (
        <section aria-labelledby="related-standards-heading" className="space-y-3">
          <h2
            id="related-standards-heading"
            className="text-base font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2"
          >
            <GitMerge className="h-4 w-4 text-blue-600" aria-hidden="true" />
            Normas Vinculadas dentro de la Familia ISO/IEC 29110
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {standard.relatedStandards.map((rel: any) => (
              <li key={rel.code}>
                <Link
                  href={`/normas/${rel.code}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 hover:border-blue-500 hover:shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {rel.code}
                    </span>
                    <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {rel.shortTitle}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-gray-400 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Apartados y Lista de Verificación Base */}
      <section aria-labelledby="checklist-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2
              id="checklist-heading"
              className="text-xl font-bold text-gray-900 dark:text-gray-100"
            >
              Apartados y Lista de Verificación Base
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Inicia la evaluación interactiva en menos de 3 clics para registrar evidencias y
              calcular el cumplimiento (RNF-01).
            </p>
          </div>
          <Link href={`/evaluaciones?norma=${standard.code}`}>
            <Button variant="default" size="sm">
              <CheckSquare className="mr-2 h-4 w-4" aria-hidden="true" />
              Evaluar Esta Norma
            </Button>
          </Link>
        </div>

        {/* Navegación rápida por apartados */}
        {standard.sections.length > 1 && (
          <nav aria-label="Índice de apartados de la norma" className="flex flex-wrap gap-2">
            {standard.sections.map((section: any) => (
              <a
                key={section.code}
                href={`#section-${section.code}`}
                className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                {section.code}: {section.name}
              </a>
            ))}
          </nav>
        )}

        {standard.sections.map((section: any) => (
          <Card key={section.code} id={`section-${section.code}`}>
            <CardHeader className="py-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">
                  <span className="font-mono text-blue-600 dark:text-blue-400 mr-2">
                    {section.code}:
                  </span>
                  {section.name}
                </CardTitle>
                <Badge variant="outline">{section.items.length} ítems</Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <ul className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                {section.items.map((item: any) => (
                  <li key={item.code} className="py-3 flex flex-col sm:flex-row justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-gray-800 dark:text-gray-200">
                          {item.code}
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          Rol: {item.targetRole}
                        </Badge>
                      </div>
                      <p className="text-gray-800 dark:text-gray-200">{item.statement}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <strong className="text-gray-700 dark:text-gray-300">
                          Evidencia esperada:
                        </strong>{' '}
                        {item.expectedDeliverable}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Navegación Secuencial del Libro Digital (Anterior / Siguiente) */}
      <nav
        aria-label="Navegación entre capítulos de la biblioteca"
        className="flex flex-col sm:flex-row justify-between gap-3 pt-4 border-t border-gray-200 dark:border-gray-800"
      >
        {standard.prevStandard ? (
          <Link href={`/normas/${standard.prevStandard.code}`} className="sm:max-w-xs">
            <Button variant="outline" size="sm" className="w-full justify-start gap-2">
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Anterior: {standard.prevStandard.code} — {standard.prevStandard.shortTitle}
              </span>
            </Button>
          </Link>
        ) : (
          <div />
        )}

        {standard.nextStandard && (
          <Link href={`/normas/${standard.nextStandard.code}`} className="sm:max-w-xs">
            <Button variant="outline" size="sm" className="w-full justify-end gap-2">
              <span className="truncate">
                Siguiente: {standard.nextStandard.code} — {standard.nextStandard.shortTitle}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Button>
          </Link>
        )}
      </nav>
    </div>
  );
}
