import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCompliance } from '../../src/core/compliance-calculator';
import type { ResponseValue } from '../../src/core/types';
import { BASIC_PROFILE, demo } from '../helpers/andestech-fixture';

describe('Evaluación demostrativa de AndesTech (seed-data)', () => {
  const codes = BASIC_PROFILE.sections.flatMap((section) => section.items.map((item) => item.code));

  test('AND-01 · califica las 67 tareas del Perfil Básico, una vez cada una', () => {
    const answered = demo.responses.map((response) => response.code);
    assert.equal(answered.length, 67);
    assert.equal(new Set(answered).size, 67);
    assert.deepEqual([...answered].sort(), [...codes].sort());
  });

  test('AND-02 · usa solo valores C, P, NC o NA y siempre explica la calificación', () => {
    for (const response of demo.responses) {
      assert.ok(['C', 'P', 'NC', 'NA'].includes(response.value), response.code);
      assert.ok(response.observations.length >= 20, `${response.code}: observación muy corta`);
      assert.ok(response.assignedRole.length > 0, response.code);
    }
  });

  test('AND-03 · las evidencias son enlaces http(s) a un dominio reservado de ejemplo', () => {
    const evidences = demo.responses.flatMap((response) => response.evidence ? [response.evidence] : []);
    assert.ok(evidences.length >= 5);
    for (const evidence of evidences) {
      assert.equal(evidence.type, 'LINK');
      assert.match(evidence.url, /^https:\/\/andestech\.example\//);
    }
  });

  test('AND-04 · el resultado esperado es 78,91 % · En progreso', () => {
    const result = calculateCompliance(demo.responses.map((response) => ({ value: response.value as ResponseValue })), 67);
    assert.deepEqual(
      [result.compliantCount, result.partiallyCompliantCount, result.nonCompliantCount, result.notApplicableCount],
      [44, 13, 7, 3]
    );
    assert.equal(result.percentage, 78.91);
    assert.equal(result.status, 'IN_PROGRESS');
  });
});
