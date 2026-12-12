import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateComplianceStatus } from '../../src/core/status-evaluator';

describe('evaluateComplianceStatus · rangos de la Tabla 4 de la guía (RF-10)', () => {
  const cases: Array<[number, string, string]> = [
    [0, 'NOT_STARTED', 'No iniciado'],
    [0.01, 'INITIAL', 'En inicio'],
    [1, 'INITIAL', 'En inicio'],
    [39.99, 'INITIAL', 'En inicio'],
    [40, 'IN_PROGRESS', 'En progreso'],
    [79.99, 'IN_PROGRESS', 'En progreso'],
    [80, 'NEARLY_CONFORMANT', 'Casi conforme'],
    [99.99, 'NEARLY_CONFORMANT', 'Casi conforme'],
    [100, 'CONFORMANT', 'Conforme'],
  ];

  for (const [percentage, status, label] of cases) {
    test(`EST · ${percentage} % → ${label}`, () => {
      const result = evaluateComplianceStatus(percentage);
      assert.equal(result.status, status);
      assert.equal(result.label, label);
      assert.ok(result.interpretation.length > 10);
    });
  }

  test('EST · sin ítems evaluados es No iniciado aunque llegue un porcentaje', () => {
    assert.equal(evaluateComplianceStatus(55, true).status, 'NOT_STARTED');
  });

  test('EST · porcentajes negativos se tratan como No iniciado', () => {
    assert.equal(evaluateComplianceStatus(-5).status, 'NOT_STARTED');
  });

  test('EST · 100 % sin evidencia queda en Casi conforme; con evidencia es Conforme', () => {
    assert.equal(evaluateComplianceStatus(100, false, true).status, 'NEARLY_CONFORMANT');
    assert.equal(evaluateComplianceStatus(100, false, false).status, 'CONFORMANT');
  });

  test('EST · cada estado tiene un color de insignia distinto', () => {
    const variants = [0, 20, 50, 90, 100].map((value) => evaluateComplianceStatus(value).badgeVariant);
    assert.equal(new Set(variants).size, 5);
  });
});
