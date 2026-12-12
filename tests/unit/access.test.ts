import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { PROTECTED_SECTIONS, loginRequiredUrl, safeNextPath, sectionName } from '../../src/lib/access';

describe('ACC: acceso sin sesión', () => {
  test('ACC-01: sin sesión solo la biblioteca queda abierta', () => {
    assert.deepEqual(Object.keys(PROTECTED_SECTIONS).sort(), ['/admin', '/evaluaciones', '/reportes', '/tablero']);
    assert.equal('/biblioteca' in PROTECTED_SECTIONS, false);
  });

  test('ACC-02: después del login solo se vuelve a rutas internas', () => {
    assert.equal(safeNextPath('/tablero?evaluacion=abc'), '/tablero?evaluacion=abc');
    for (const unsafe of ['https://ejemplo.com', '//ejemplo.com', '/\\ejemplo.com', 'tablero', '', null, undefined]) {
      assert.equal(safeNextPath(unsafe), null, String(unsafe));
    }
  });

  test('ACC-03: la redirección lleva a la biblioteca con el aviso y el destino', () => {
    const url = new URL(loginRequiredUrl('/reportes'), 'http://localhost');
    assert.equal(url.pathname, '/biblioteca');
    assert.equal(url.searchParams.get('acceso'), 'requerido');
    assert.equal(url.searchParams.get('destino'), '/reportes');
    assert.equal(sectionName('/admin'), 'Administración');
    assert.equal(sectionName('/tablero?evaluacion=1'), 'Tablero');
    assert.equal(sectionName('/biblioteca'), null);
  });
});
