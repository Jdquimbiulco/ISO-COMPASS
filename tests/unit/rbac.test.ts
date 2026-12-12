import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getRolePermissions, hashPassword, verifyPassword } from '../../src/core/rbac';

describe('RBAC · permisos por rol (RNF-03, M7)', () => {
  test('RB-01 · el administrador tiene control total', () => {
    const p = getRolePermissions('ADMIN');
    assert.ok(p.canManageUsers && p.canManageFamiliesAndStandards && p.canEditEvaluations && p.canReadLibraryAndReports);
  });

  test('RB-02 · el evaluador califica pero no administra', () => {
    const p = getRolePermissions('EVALUATOR');
    assert.equal(p.canEditEvaluations, true);
    assert.equal(p.canReadLibraryAndReports, true);
    assert.equal(p.canManageUsers, false);
    assert.equal(p.canManageFamiliesAndStandards, false);
  });

  test('RB-03 · el consultor solo lee biblioteca, tableros y reportes', () => {
    const p = getRolePermissions('CONSULTANT');
    assert.equal(p.canReadLibraryAndReports, true);
    assert.equal(p.canEditEvaluations, false);
    assert.equal(p.canManageUsers, false);
  });

  test('RB-04 · un rol desconocido cae en el permiso más restrictivo', () => {
    const p = getRolePermissions('HACKER' as never);
    assert.equal(p.role, 'CONSULTANT');
    assert.equal(p.canEditEvaluations, false);
  });

  test('RB-05 · todos los roles pueden descargar reportes (M6)', () => {
    for (const role of ['ADMIN', 'EVALUATOR', 'CONSULTANT'] as const) {
      assert.equal(getRolePermissions(role).canReadLibraryAndReports, true, role);
    }
  });
});

describe('Contraseñas cifradas con bcrypt (RNF-03)', () => {
  test('RB-06 · el hash no guarda la contraseña en texto plano y se verifica', () => {
    const hash = hashPassword('Clave-Segura-2026');
    assert.notEqual(hash, 'Clave-Segura-2026');
    assert.match(hash, /^\$2[aby]\$10\$/);
    assert.equal(verifyPassword('Clave-Segura-2026', hash), true);
  });

  test('RB-07 · rechaza contraseñas incorrectas o vacías', () => {
    const hash = hashPassword('otra-clave');
    assert.equal(verifyPassword('incorrecta', hash), false);
    assert.equal(verifyPassword('', hash), false);
    assert.equal(verifyPassword('otra-clave', ''), false);
  });

  test('RB-08 · cada hash usa una sal distinta aunque la contraseña se repita', () => {
    const first = hashPassword('Clave-Repetida-2026');
    const second = hashPassword('Clave-Repetida-2026');
    assert.notEqual(first, second);
    assert.equal(verifyPassword('Clave-Repetida-2026', first), true);
    assert.equal(verifyPassword('Clave-Repetida-2026', second), true);
  });
});
