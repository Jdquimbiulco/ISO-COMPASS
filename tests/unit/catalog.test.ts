import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog, BASIC_PROFILE } from '../helpers/andestech-fixture';

/** Partes y ediciones de la Tabla 6 de la guía de actividad. */
const TABLE_6: Record<string, string> = {
  '29110-1-1': '2024',
  '29110-1-2': '2024',
  '29110-2-1': '2015',
  '29110-3-1': '2020',
  '29110-3-2': '2018 + Amd 1:2025',
  '29110-4-1': '2018',
  '29110-5-1-1': '2012',
  '29110-5-1-2': '2011',
  '29110-5-1-3': '2017',
  '29110-5-1-4': '2018',
  '29110-5-3': '2018',
  '29110-5-4': '2025',
  '29110-5-6-1': '2015',
  '29110-5-6-2': '2014',
};

const itemsOf = (standard: (typeof catalog.standards)[number]) =>
  standard.sections.reduce((total, section) => total + section.items.length, 0);

describe('Catálogo ISO/IEC 29110 · contenido mínimo (Tabla 6, RF-01, RF-02, RF-04)', () => {
  test('CAT-01 · contiene las 14 partes de la Tabla 6 con su edición', () => {
    const byCode = new Map(catalog.standards.map((standard) => [standard.code, standard]));
    for (const [code, edition] of Object.entries(TABLE_6)) {
      assert.ok(byCode.has(code), `falta ${code}`);
      assert.equal(byCode.get(code)!.edition, edition, code);
    }
    assert.equal(catalog.standards.length, 14);
  });

  test('CAT-02 · cada parte tiene al menos cinco ítems de verificación (sección 6)', () => {
    for (const standard of catalog.standards) assert.ok(itemsOf(standard) >= 5, standard.code);
  });

  test('CAT-03 · el Perfil Básico tiene las 67 tareas GP e IS organizadas en 10 actividades', () => {
    assert.equal(itemsOf(BASIC_PROFILE), 67);
    assert.deepEqual(BASIC_PROFILE.sections.map((section) => section.code),
      ['GP.1', 'GP.2', 'GP.3', 'GP.4', 'IS.1', 'IS.2', 'IS.3', 'IS.4', 'IS.5', 'IS.6']);
  });

  test('CAT-04 · cada introducción es paráfrasis propia y cita su fuente en formato APA', () => {
    for (const standard of catalog.standards) {
      assert.ok(standard.introduction.length >= 150, `${standard.code}: introducción muy breve`);
      assert.match(standard.introduction, /\((ISO\/IEC|Laporte), \d{4}[a-d]?[^)]*\)/, `${standard.code}: sin cita`);
    }
  });

  test('CAT-05 · el botón de consulta apunta a la ficha oficial de ISO por HTTPS', () => {
    for (const standard of catalog.standards) {
      assert.match(standard.officialUrl, /^https:\/\/www\.iso\.org\/standard\/\d+\.html$/, standard.code);
      assert.ok(standard.sources.some((source) => source.url === standard.officialUrl), `${standard.code}: la fuente principal no coincide`);
    }
  });

  test('CAT-06 · cada parte declara tipo de acceso, audiencia, perfiles y normas vinculadas válidas (M2, M3)', () => {
    const codes = new Set(catalog.standards.map((standard) => standard.code));
    for (const standard of catalog.standards) {
      assert.ok(['FREE', 'ISO_PAID', 'INSTITUTIONAL'].includes(standard.accessType), standard.code);
      assert.ok(standard.targetAudience.length > 0 && standard.profiles.length > 0, standard.code);
      assert.ok(standard.related.length > 0, standard.code);
      for (const code of standard.related) assert.ok(codes.has(code), `${standard.code} enlaza a ${code}, que no existe`);
    }
  });

  test('CAT-07 · los códigos de apartados e ítems no se repiten dentro de cada norma', () => {
    for (const standard of catalog.standards) {
      const sections = standard.sections.map((section) => section.code);
      assert.equal(new Set(sections).size, sections.length, standard.code);
      for (const section of standard.sections) {
        const items = section.items.map((item) => item.code);
        assert.equal(new Set(items).size, items.length, `${standard.code} ${section.code}`);
      }
    }
  });
});
