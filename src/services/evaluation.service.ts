import { analyzeGaps } from '@/core/gap-analyzer';
import { calculateCompliance } from '@/core/compliance-calculator';
import { EvaluationData } from '@/lib/evaluations-data';
import { AuthService } from '@/services/auth.service';

export { EvaluationData, EvaluationError, MAX_EVIDENCE_BYTES } from '@/lib/evaluations-data';

export async function getEvaluationUser() {
  const session = AuthService.getAuthenticatedSession();
  return session ? EvaluationData.getUser(session.id) : null;
}

/**
 * Carga en paralelo el usuario, la lista de evaluaciones y la evaluación elegida
 * (o la más reciente). Las consultas usan el rol firmado en la cookie; si el rol
 * guardado en la base cambió desde el inicio de sesión, se repiten con el rol real.
 */
export async function getEvaluationContext(selectedId?: string, standardCode?: string) {
  const session = AuthService.getAuthenticatedSession();
  if (!session) return null;

  const load = (viewer: typeof session) => Promise.all([
    EvaluationData.list(viewer, standardCode),
    EvaluationData.get(viewer, selectedId, standardCode),
  ]);
  const [user, [evaluations, evaluation]] = await Promise.all([EvaluationData.getUser(session.id), load(session)]);
  if (!user) return null;
  if (user.role !== session.role) {
    const [fresh, freshEvaluation] = await load(user);
    return { user, evaluations: fresh, evaluation: freshEvaluation, selected: selectedId ?? fresh[0]?.id };
  }
  return { user, evaluations, evaluation, selected: selectedId ?? evaluations[0]?.id };
}

export function getEvaluationResults(evaluation: NonNullable<Awaited<ReturnType<typeof EvaluationData.get>>>) {
  const responsesById = new Map(evaluation.responses.map((response) => [response.itemId, response]));
  const items = evaluation.standard.sections.flatMap((section) =>
    section.items.map((item) => ({ ...item, response: responsesById.get(item.id) }))
  );
  const compliance = calculateCompliance(items.flatMap((item) => item.response ? [item.response] : []), items.length);
  const processItems = new Map<string, typeof items>();

  for (const item of items) {
    const process = /^(GP|IS)(\.|$)/.exec(item.code)?.[1];
    if (!process) continue;
    const group = processItems.get(process);
    if (group) group.push(item);
    else processItems.set(process, [item]);
  }

  const processes = Array.from(processItems, ([name, group]) => ({
    name,
    percentage: calculateCompliance(group.flatMap((item) => item.response ? [item.response] : []), group.length).percentage,
  }));

  return { compliance, processes, gaps: analyzeGaps(items) };
}
