/**
 * Capítulos de la biblioteca (M1). Organizan las partes de una familia por tipo de documento
 * (RF-01) y alimentan el índice general, la navegación por capítulos y el mapa de la familia (RF-03).
 * Adaptado del mapa interactivo de la biblioteca (Martín Cordero, LT).
 */
export type StandardCategoryKey = 'OVERVIEW' | 'FRAMEWORK' | 'SPECIFICATIONS' | 'GUIDELINES' | 'ASSESSMENT';

export interface ChapterMeta {
  category: StandardCategoryKey;
  number: number;
  title: string;
  description: string;
  audience: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    category: 'OVERVIEW',
    number: 1,
    title: 'Visión general y vocabulario',
    description: 'Conceptos de las VSE, estructura de la serie y términos comunes.',
    audience: 'Todas las partes interesadas',
  },
  {
    category: 'FRAMEWORK',
    number: 2,
    title: 'Marco y taxonomía de perfiles',
    description: 'Reglas para derivar perfiles a partir de ISO/IEC/IEEE 12207 y 15288.',
    audience: 'Productores de normas y líderes técnicos',
  },
  {
    category: 'SPECIFICATIONS',
    number: 3,
    title: 'Especificaciones de perfiles',
    description: 'Requisitos normativos («qué hacer») para declarar conformidad.',
    audience: 'Líderes de calidad, analistas y auditores',
  },
  {
    category: 'GUIDELINES',
    number: 4,
    title: 'Guías de gestión e ingeniería',
    description: '«Cómo hacerlo»: perfiles de software, desarrollo ágil, servicios TI y sistemas.',
    audience: 'Equipos de proyecto de la VSE',
  },
  {
    category: 'ASSESSMENT',
    number: 5,
    title: 'Evaluación y certificación',
    description: 'Diagnóstico de procesos y esquema de certificación de conformidad.',
    audience: 'Evaluadores, auditores y organismos certificadores',
  },
];

const byCategory = new Map(CHAPTERS.map((chapter) => [chapter.category, chapter]));

export function chapterFor(category: string): ChapterMeta | undefined {
  return byCategory.get(category as StandardCategoryKey);
}

/** Ruta progresiva de los perfiles genéricos de software (Entrada → Avanzado). */
export const PROFILE_ROADMAP = ['29110-5-1-1', '29110-5-1-2', '29110-5-1-3', '29110-5-1-4'];

/** Guías especializadas que complementan los perfiles genéricos. */
export const SPECIALIZED_GUIDES = ['29110-5-4', '29110-5-3', '29110-5-6-1', '29110-5-6-2'];

/** Normas transversales: visión, marco, especificación y evaluación. */
export const FOUNDATION_PARTS = ['29110-1-1', '29110-1-2', '29110-2-1', '29110-4-1', '29110-3-1', '29110-3-2'];

/** Ancla estable de un capítulo dentro de la biblioteca (`#familia-categoria`). */
export function chapterAnchor(familyCode: string, category: string): string {
  return (familyCode + '-' + category).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
}
