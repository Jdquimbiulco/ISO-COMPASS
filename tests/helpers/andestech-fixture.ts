import catalog from '../../prisma/seed-data/iso-29110-standards.json';
import type { ResponseValue } from '../../src/core/types';

export { catalog };

export const BASIC_PROFILE = catalog.standards.find((standard) => standard.code === '29110-5-1-2')!;

/** Ciclos de calificación que usa `prisma/seed.ts` (DEMO_SEED=true) para AndesTech. */
export const CHECKPOINTS = {
  lineaBase: { id: 'andestech-basico-linea-base', date: '2026-11-27T15:00:00Z', cycle: ['C', 'P', 'C', 'NC', 'C', 'NA', 'C', 'C'] },
  seguimiento: { id: 'andestech-basico-seguimiento', date: '2026-12-04T15:00:00Z', cycle: ['C', 'C', 'C', 'P', 'C', 'C', 'NC', 'C', 'C', 'NA'] },
} as const satisfies Record<string, { id: string; date: string; cycle: readonly ResponseValue[] }>;

/**
 * Reproduce en memoria la forma que devuelve `EvaluationData.get()` para una evaluación
 * demostrativa de AndesTech, con las mismas respuestas que crea el seed, sin base de datos.
 */
export function buildAndesTechEvaluation(checkpoint: keyof typeof CHECKPOINTS = 'lineaBase', options: { answered?: number } = {}) {
  const { id, date, cycle } = CHECKPOINTS[checkpoint];
  const evaluationDate = new Date(date);
  const sections = BASIC_PROFILE.sections
    .filter((section) => section.code !== 'GP' && section.code !== 'IS')
    .map((section, sectionIndex) => ({
      id: `sec-${section.code}`,
      standardId: 'std-basic',
      code: section.code,
      name: section.name,
      orderIndex: sectionIndex,
      createdAt: evaluationDate,
      updatedAt: evaluationDate,
      items: section.items.map((item, itemIndex) => ({
        id: `item-${item.code}`,
        sectionId: `sec-${section.code}`,
        code: item.code,
        statement: item.statement,
        expectedDeliverable: item.expectedDeliverable,
        targetRole: item.targetRole,
        orderIndex: itemIndex,
        createdAt: evaluationDate,
        updatedAt: evaluationDate,
      })),
    }));

  const items = sections.flatMap((section) => section.items);
  const answered = options.answered ?? items.length;
  const responses = items.slice(0, answered).map((item, index) => {
    const value = cycle[index % cycle.length] as ResponseValue;
    return {
      id: `resp-${item.code}`,
      evaluationId: id,
      itemId: item.id,
      value,
      observations: 'Respuesta de demostración para ' + item.code + '.',
      assignedRole: item.targetRole,
      evaluationDate,
      createdAt: evaluationDate,
      updatedAt: evaluationDate,
      evidences: value === 'C' ? [{ id: `ev-${item.code}`, title: `Demostracion-${item.code}.txt`, type: 'FILE' as const }] : [],
    };
  });

  return {
    id,
    organizationId: 'vse-demo-espe-01',
    standardId: 'std-basic',
    evaluatorId: 'usr-eval',
    evaluationDate,
    compliancePercentage: 0,
    status: 'NOT_STARTED' as const,
    notes: 'Datos de demostración.',
    createdAt: evaluationDate,
    updatedAt: evaluationDate,
    organization: {
      id: 'vse-demo-espe-01',
      name: 'AndesTech Solutions (VSE Piloto)',
      teamSize: 6,
      targetProfile: 'Perfil Básico',
      description: null,
      createdAt: evaluationDate,
      updatedAt: evaluationDate,
    },
    evaluator: { name: 'Evaluación de calidad' },
    standard: {
      id: 'std-basic',
      familyId: 'fam-29110',
      code: BASIC_PROFILE.code,
      title: BASIC_PROFILE.title,
      shortTitle: BASIC_PROFILE.shortTitle,
      edition: BASIC_PROFILE.edition,
      category: 'GUIDELINES' as const,
      targetAudience: BASIC_PROFILE.targetAudience,
      purpose: BASIC_PROFILE.purpose,
      introduction: BASIC_PROFILE.introduction,
      officialUrl: BASIC_PROFILE.officialUrl,
      accessType: 'ISO_PAID' as const,
      createdAt: evaluationDate,
      updatedAt: evaluationDate,
      sections,
    },
    responses,
  };
}
