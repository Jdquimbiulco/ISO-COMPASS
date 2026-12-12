import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeGaps, RawEvaluationItem } from '../../src/core/gap-analyzer';

const item = (code: string, value?: 'C' | 'P' | 'NC' | 'NA'): RawEvaluationItem => ({
  id: `id-${code}`,
  code,
  statement: `Práctica ${code}`,
  expectedDeliverable: `Producto ${code}`,
  targetRole: 'GP',
  response: value ? { value } : null,
});

describe('analyzeGaps · matriz de brechas (RF-12)', () => {
  test('BR-01 · solo NC y P generan brecha', () => {
    const gaps = analyzeGaps([item('GP.1.1', 'C'), item('GP.1.2', 'P'), item('GP.1.3', 'NC'), item('GP.1.4', 'NA'), item('GP.1.5')]);
    assert.deepEqual(gaps.map((gap) => gap.itemCode), ['GP.1.2', 'GP.1.3']);
  });

  test('BR-02 · un NC es brecha total de prioridad alta', () => {
    const [gap] = analyzeGaps([item('IS.3.7', 'NC')]);
    assert.equal(gap.gapType, 'BRECHA_TOTAL');
    assert.equal(gap.priority, 'ALTA');
    assert.match(gap.suggestedAction, /Producto IS\.3\.7/);
    assert.match(gap.suggestedAction, /rol GP/);
  });

  test('BR-03 · un P es brecha parcial de prioridad media', () => {
    const [gap] = analyzeGaps([item('IS.4.4', 'P')]);
    assert.equal(gap.gapType, 'BRECHA_PARCIAL');
    assert.equal(gap.priority, 'MEDIA');
  });

  test('BR-04 · conserva los datos del ítem para el reporte', () => {
    const [gap] = analyzeGaps([item('GP.3.3', 'NC')]);
    assert.equal(gap.itemId, 'id-GP.3.3');
    assert.equal(gap.statement, 'Práctica GP.3.3');
    assert.equal(gap.expectedDeliverable, 'Producto GP.3.3');
    assert.equal(gap.targetRole, 'GP');
  });

  test('BR-05 · sin calificaciones no hay brechas', () => {
    assert.deepEqual(analyzeGaps([item('A'), item('B')]), []);
  });
});
