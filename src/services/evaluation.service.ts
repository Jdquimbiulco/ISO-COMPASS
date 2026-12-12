import { analyzeGaps } from '@/core/gap-analyzer';
import { calculateCompliance } from '@/core/compliance-calculator';
import { EvaluationData } from '@/lib/evaluations-data';
import { AuthService } from '@/services/auth.service';
import type { EvaluationReportData } from '@/services/reports.service';

export { EvaluationData, EvaluationError, MAX_EVIDENCE_BYTES } from '@/lib/evaluations-data';

type LoadedEvaluation = NonNullable<Awaited<ReturnType<typeof EvaluationData.get>>>;

const reportDate = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'America/Guayaquil' });
const reportDateTime = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Guayaquil' });

export async function getEvaluationUser() {
  return AuthService.getAuthenticatedSession();
}

/**
 * Carga en paralelo la lista de evaluaciones visibles y la evaluación elegida
 * (o la más reciente si no se indica). Evita encadenar consultas (RNF-04).
 */
export async function getEvaluationContext(selectedId?: string, standardCode?: string, withOptions = false) {
  const user = await AuthService.getAuthenticatedSession();
  if (!user) return null;
  const canEdit = AuthService.getPermissions(user.role).canEditEvaluations;
  const [evaluations, evaluation, options] = await Promise.all([
    EvaluationData.list(user, standardCode),
    EvaluationData.get(user, selectedId, standardCode),
    withOptions && canEdit ? EvaluationData.getOptions() : undefined,
  ]);
  return { user, canEdit, evaluations, evaluation, options, selected: selectedId ?? evaluations[0]?.id };
}

export function getEvaluationResults(evaluation: LoadedEvaluation) {
  const responsesById = new Map(evaluation.responses.map((response) => [response.itemId, response]));
  const readResponses = (items: Array<{ response?: typeof evaluation.responses[number] }>) =>
    items.flatMap(({ response }) => response ? [{ value: response.value, hasEvidence: response.evidences.length > 0 }] : []);
  const items = evaluation.standard.sections.flatMap((section) =>
    section.items.map((item) => ({ ...item, response: responsesById.get(item.id) }))
  );
  const compliance = calculateCompliance(readResponses(items), items.length);
  const processItems = new Map<string, typeof items>();

  for (const item of items) {
    const process = /^(GP|IS)(\.|$)/.exec(item.code)?.[1];
    const key = process ?? item.code.split(".")[0];
    const group = processItems.get(key);
    if (group) group.push(item);
    else processItems.set(key, [item]);
  }

  const processes = Array.from(processItems, ([name, group]) => ({
    name,
    percentage: calculateCompliance(readResponses(group), group.length).percentage,
  }));

  return { compliance, processes, gaps: analyzeGaps(items) };
}

/** Datos del reporte M6: resumen, brechas y detalle por ítem con responsable y fecha. */
export function buildEvaluationReport(evaluation: LoadedEvaluation, generatedAt = new Date()): EvaluationReportData {
  const { compliance, gaps } = getEvaluationResults(evaluation);
  const responsesById = new Map(evaluation.responses.map((response) => [response.itemId, response]));
  return {
    organizationName: evaluation.organization.name,
    teamSize: evaluation.organization.teamSize,
    targetProfile: evaluation.organization.targetProfile,
    standardCode: evaluation.standard.code,
    standardTitle: evaluation.standard.title,
    evaluatorName: evaluation.evaluator.name,
    evaluationDate: reportDate.format(evaluation.evaluationDate),
    generatedAt: reportDateTime.format(generatedAt),
    results: compliance,
    gaps,
    items: evaluation.standard.sections.flatMap((section) => section.items.map((item) => {
      const response = responsesById.get(item.id);
      return {
        section: section.code + ' · ' + section.name,
        code: item.code,
        statement: item.statement,
        value: response?.value ?? null,
        assignedRole: response?.assignedRole ?? null,
        date: response ? reportDate.format(response.evaluationDate) : '',
        observations: response?.observations ?? null,
        evidences: response?.evidences.length ?? 0,
      };
    })),
  };
}
