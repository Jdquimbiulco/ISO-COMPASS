import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateCompliance } from '../src/core/compliance-calculator';
import { evaluateComplianceStatus } from '../src/core/status-evaluator';
import { getRolePermissions, hashPassword, verifyPassword } from '../src/core/rbac';
import { ReportsService } from '../src/services/reports.service';
import { loginDestination } from '../src/lib/login-navigation';

test('Fórmula ISO 29110: Caso base 100% conforme', () => {
  const responses = [
    { value: 'C' },
    { value: 'C' },
    { value: 'C' },
    { value: 'C' },
  ];
  const res = calculateCompliance(responses);
  assert.equal(res.percentage, 100.0);
  assert.equal(res.status, 'CONFORMANT');
});

test('Fórmula ISO 29110: Cálculo con ítems parciales y no aplica (NA)', () => {
  // T = 10, C = 4, P = 2, NC = 2, NA = 2
  // Aplicables = 10 - 2 = 8
  // Puntos = 4 + (0.5 * 2) = 5
  // Porcentaje = (5 / 8) * 100 = 62.5% -> En progreso
  const responses = [
    { value: 'C' }, { value: 'C' }, { value: 'C' }, { value: 'C' },
    { value: 'P' }, { value: 'P' },
    { value: 'NC' }, { value: 'NC' },
    { value: 'NA' }, { value: 'NA' },
  ];
  const res = calculateCompliance(responses, 10);
  assert.equal(res.percentage, 62.5);
  assert.equal(res.applicableItems, 8);
  assert.equal(res.status, 'IN_PROGRESS');
});

test('Fórmula ISO 29110: Borde cuando todos los ítems son NA (división por cero prevenida)', () => {
  const responses = [
    { value: 'NA' },
    { value: 'NA' },
  ];
  const res = calculateCompliance(responses, 2);
  assert.equal(res.percentage, 0.0);
  assert.equal(res.applicableItems, 0);
  assert.equal(res.status, 'NOT_STARTED');
});

test('Fórmula ISO 29110: Verificación de rangos de estado (Tabla 4)', () => {
  assert.equal(evaluateComplianceStatus(0).status, 'NOT_STARTED');
  assert.equal(evaluateComplianceStatus(1).status, 'INITIAL');
  assert.equal(evaluateComplianceStatus(39.9).status, 'INITIAL');
  assert.equal(evaluateComplianceStatus(40).status, 'IN_PROGRESS');
  assert.equal(evaluateComplianceStatus(79.9).status, 'IN_PROGRESS');
  assert.equal(evaluateComplianceStatus(80).status, 'NEARLY_CONFORMANT');
  assert.equal(evaluateComplianceStatus(99.9).status, 'NEARLY_CONFORMANT');
  assert.equal(evaluateComplianceStatus(100).status, 'CONFORMANT');
});

test('Seguridad RNF-03 & M7: Verificación de hash bcryptjs para cuentas RBAC', () => {
  const password = 'Clave de prueba de ISO-COMPASS';
  const hash = hashPassword(password);
  assert.equal(verifyPassword(password, hash), true);
  assert.equal(verifyPassword('Clave incorrecta', hash), false);
});

test('Seguridad RNF-03 & M7: Matriz de permisos RBAC (ADMIN, EVALUATOR, CONSULTANT)', () => {
  const adminPerms = getRolePermissions('ADMIN');
  assert.equal(adminPerms.canManageUsers, true);
  assert.equal(adminPerms.canManageFamiliesAndStandards, true);
  assert.equal(adminPerms.canEditEvaluations, true);

  const evaluatorPerms = getRolePermissions('EVALUATOR');
  assert.equal(evaluatorPerms.canManageUsers, false);
  assert.equal(evaluatorPerms.canManageFamiliesAndStandards, false);
  assert.equal(evaluatorPerms.canEditEvaluations, true);

  const consultantPerms = getRolePermissions('CONSULTANT');
  assert.equal(consultantPerms.canManageUsers, false);
  assert.equal(consultantPerms.canManageFamiliesAndStandards, false);
  assert.equal(consultantPerms.canEditEvaluations, false);
  assert.equal(consultantPerms.canReadLibraryAndReports, true);
});

test('0 % con evidencia de revisión se distingue de una evaluación sin iniciar', () => {
  assert.equal(calculateCompliance([{ value: 'NC' }], 1).status, 'INITIAL');
  assert.equal(calculateCompliance([], 1).status, 'NOT_STARTED');
});

test('100 % exige evidencia para el estado Conforme', () => {
  assert.equal(calculateCompliance([{ value: 'C', hasEvidence: false }], 1).status, 'NEARLY_CONFORMANT');
  assert.equal(calculateCompliance([{ value: 'C', hasEvidence: true }], 1).status, 'CONFORMANT');
});

test('PDF y CSV incorporan datos de la evaluación y el CSV neutraliza fórmulas', () => {
  const report = {
    organizationName: '=DEMO', teamSize: 6, targetProfile: 'Básico',
    standardCode: '29110-5-1-2', standardTitle: 'Perfil Básico', evaluatorName: 'Evaluación de calidad',
    evaluationDate: '4 dic. 2026', results: calculateCompliance([{ value: 'NC' }]), gaps: [],
  };
  const csv = ReportsService.csv(report);
  assert.ok(csv.includes("'=DEMO"));
  assert.ok(csv.includes('29110-5-1-2'));
  assert.equal(Buffer.from(ReportsService.pdf(report)).subarray(0, 5).toString(), '%PDF-');
});

test('El login vuelve a una ruta interna y conserva la evaluación seleccionada', () => {
  assert.equal(loginDestination('/tablero?evaluacion=demo#historial', 'EVALUATOR'), '/tablero?evaluacion=demo#historial');
  assert.equal(loginDestination('/admin', 'CONSULTANT'), '/evaluaciones');
  assert.equal(loginDestination('//externo.example/tablero', 'EVALUATOR'), '/evaluaciones');
  assert.equal(loginDestination('/login?next=/tablero', 'ADMIN'), '/admin');
});
