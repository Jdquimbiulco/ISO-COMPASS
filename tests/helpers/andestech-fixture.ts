import catalog from '../../prisma/seed-data/iso-29110-standards.json';
import demo from '../../prisma/seed-data/andestech-evaluation.json';
import type { ResponseValue } from '../../src/core/types';

export { catalog, demo };

export const BASIC_PROFILE = catalog.standards.find((standard) => standard.code === '29110-5-1-2')!;

/**
 * Reproduce en memoria la forma que devuelve EvaluationData.get() para la
 * evaluación demostrativa de AndesTech, sin necesitar la base de datos.
 */
export function buildAndesTechEvaluation(options: { only?: string[] } = {}) {
  const values = new Map(demo.responses.map((response) => [response.code, response]));
  const evaluationDate = new Date(demo.evaluationDate);
  const sections = BASIC_PROFILE.sections.map((section, sectionIndex) => ({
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

  const responses = sections.flatMap((section) => section.items).flatMap((item) => {
    const entry = values.get(item.code);
    if (!entry || (options.only && !options.only.includes(item.code))) return [];
    return [{
      id: `resp-${item.code}`,
      evaluationId: demo.evaluationId,
      itemId: item.id,
      value: entry.value as ResponseValue,
      observations: entry.observations,
      assignedRole: entry.assignedRole,
      evaluationDate,
      createdAt: evaluationDate,
      updatedAt: evaluationDate,
      evidences: entry.evidence ? [{ id: `ev-${item.code}`, title: entry.evidence.title, type: 'LINK' as const }] : [],
    }];
  });

  return {
    id: demo.evaluationId,
    organizationId: demo.organizationId,
    standardId: 'std-basic',
    evaluatorId: 'usr-eval-02',
    evaluationDate,
    compliancePercentage: 0,
    status: 'NOT_STARTED' as const,
    notes: demo.notes,
    createdAt: evaluationDate,
    updatedAt: evaluationDate,
    organization: {
      id: demo.organizationId,
      name: 'AndesTech Solutions (VSE Piloto)',
      teamSize: 6,
      targetProfile: 'Perfil Básico',
      description: null,
      createdAt: evaluationDate,
      updatedAt: evaluationDate,
    },
    evaluator: { name: 'Ing. Evaluador Calidad' },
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
      accessType: 'FREE' as const,
      createdAt: evaluationDate,
      updatedAt: evaluationDate,
      sections,
    },
    responses,
  };
}
