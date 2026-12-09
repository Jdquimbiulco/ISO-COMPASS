import { analyzeGaps } from '@/core/gap-analyzer';
import { calculateCompliance } from '@/core/compliance-calculator';
import { EvaluationData } from '@/lib/evaluations-data';
import { AuthService } from '@/services/auth.service';

export { EvaluationData, EvaluationError, MAX_EVIDENCE_BYTES } from '@/lib/evaluations-data';

export async function getEvaluationUser() {
  return AuthService.getAuthenticatedSession();
}

export function getEvaluationResults(evaluation: NonNullable<Awaited<ReturnType<typeof EvaluationData.get>>>) {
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
