import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCompliance } from '../../src/core/compliance-calculator';
import type { ResponseValue } from '../../src/core/types';

const answers = (...values: ResponseValue[]) => values.map((value) => ({ value }));

describe('calculateCompliance · fórmula [(C + 0,5·P) / (T − NA)] × 100 (RF-09)', () => {
  test('CP-01 · ejemplo de la guía: 8 C, 3 P, 1 NC sobre 12 ítems = 79,17 %', () => {
    const result = calculateCompliance(answers(...Array(8).fill('C'), 'P', 'P', 'P', 'NC'), 12);
    assert.equal(result.score, 9.5);
    assert.equal(result.applicableItems, 12);
    assert.equal(result.percentage, 79.17);
    assert.equal(result.status, 'IN_PROGRESS');
  });

  test('CP-02 · los NA se descuentan del total de ítems aplicables', () => {
    const result = calculateCompliance(answers('C', 'C', 'NA', 'NA'), 4);
    assert.equal(result.applicableItems, 2);
    assert.equal(result.percentage, 100);
    assert.equal(result.status, 'CONFORMANT');
  });

  test('CP-03 · los ítems sin calificar cuentan en T y bajan el porcentaje', () => {
    const result = calculateCompliance(answers('C', 'C'), 10);
    assert.equal(result.totalItems, 10);
    assert.equal(result.percentage, 20);
    assert.equal(result.status, 'INITIAL');
  });

  test('CP-04 · un Cumple parcialmente vale la mitad de un Cumple', () => {
    assert.equal(calculateCompliance(answers('P', 'P'), 2).percentage, 50);
    assert.equal(calculateCompliance(answers('C', 'NC'), 2).percentage, 50);
  });

  test('CP-05 · sin respuestas el estado es No iniciado y el porcentaje 0', () => {
    const result = calculateCompliance([], 67);
    assert.equal(result.percentage, 0);
    assert.equal(result.status, 'NOT_STARTED');
    assert.equal(result.statusLabel, 'No iniciado');
  });

  test('CP-06 · todos los ítems NA no provocan división por cero', () => {
    const result = calculateCompliance(answers('NA', 'NA', 'NA'), 3);
    assert.equal(result.applicableItems, 0);
    assert.equal(result.percentage, 0);
    assert.ok(Number.isFinite(result.percentage));
  });

  test('CP-07 · redondea a dos decimales', () => {
    assert.equal(calculateCompliance(answers('C'), 3).percentage, 33.33);
    assert.equal(calculateCompliance(answers('C', 'C'), 3).percentage, 66.67);
  });

  test('CP-08 · sin total explícito usa la cantidad de respuestas como T', () => {
    const result = calculateCompliance(answers('C', 'NC', 'NC', 'NC'));
    assert.equal(result.totalItems, 4);
    assert.equal(result.percentage, 25);
  });

  test('CP-09 · cuenta por separado cada tipo de calificación', () => {
    const result = calculateCompliance(answers('C', 'C', 'P', 'NC', 'NC', 'NC', 'NA'), 7);
    assert.deepEqual(
      [result.compliantCount, result.partiallyCompliantCount, result.nonCompliantCount, result.notApplicableCount],
      [2, 1, 3, 1]
    );
  });

  test('CP-11 · un Cumple sin evidencia impide el estado Conforme', () => {
    assert.equal(calculateCompliance([{ value: 'C', hasEvidence: false }, { value: 'C', hasEvidence: true }], 2).status, 'NEARLY_CONFORMANT');
    assert.equal(calculateCompliance([{ value: 'C', hasEvidence: true }, { value: 'NA' }], 2).status, 'CONFORMANT');
  });

  test('CP-12 · 99,995 % no se redondea a Conforme si queda un ítem pendiente', () => {
    const responses = [...Array(19999).fill({ value: 'C' }), { value: 'P' }] as Array<{ value: ResponseValue }>;
    const result = calculateCompliance(responses, 20000);
    assert.equal(result.percentage, 100);
    assert.equal(result.status, 'NEARLY_CONFORMANT');
  });

  test('CP-10 · el porcentaje nunca supera 100 aunque haya más respuestas que ítems', () => {
    const result = calculateCompliance(answers('C', 'C', 'C'), 2);
    assert.equal(result.percentage, 100);
  });
});
