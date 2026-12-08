import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BASIC_PROFILE, catalog } from '../helpers/andestech-fixture';

const EXPECTED_CODES = [
  '29110-1-1', '29110-1-2', '29110-2-1', '29110-3-1', '29110-3-2', '29110-4-1', '29110-5-1-1',
  '29110-5-1-2', '29110-5-1-3', '29110-5-1-4', '29110-5-3', '29110-5-4', '29110-5-6-1',
];

describe('Catálogo de normas · seed-data (M1, M2, M3)', () => {
  test('CAT-01 · contiene las 13 normas asignadas, sin duplicados', () => {
    const codes = catalog.standards.map((standard) => standard.code);
    assert.deepEqual([...codes].sort(), [...EXPECTED_CODES].sort());
    assert.equal(new Set(codes).size, codes.length);
  });

  test('CAT-02 · cada norma enlaza a su ficha oficial en iso.org', () => {
    for (const standard of catalog.standards) {
      assert.match(standard.officialUrl, /^https:\/\/www\.iso\.org\/standard\/\d+\.html$/, standard.code);
    }
    const urls = catalog.standards.map((standard) => standard.officialUrl);
    assert.equal(new Set(urls).size, urls.length, 'dos normas comparten el mismo enlace oficial');
  });

  test('CAT-03 · cada norma tiene ficha técnica completa y un tipo de acceso válido', () => {
    for (const standard of catalog.standards) {
      for (const field of ['title', 'shortTitle', 'edition', 'targetAudience', 'purpose', 'introduction'] as const) {
        assert.ok(standard[field].trim().length > 0, `${standard.code}.${field}`);
      }
      assert.ok(['FREE', 'ISO_PAID', 'INSTITUTIONAL'].includes(standard.accessType), standard.code);
      assert.ok(['OVERVIEW', 'FRAMEWORK', 'ASSESSMENT', 'SPECIFICATIONS', 'GUIDELINES'].includes(standard.category), standard.code);
    }
  });

  test('CAT-04 · los códigos de ítem son únicos dentro de cada norma y tienen rol y producto', () => {
    for (const standard of catalog.standards) {
      const items = standard.sections.flatMap((section) => section.items);
      assert.ok(items.length > 0, standard.code);
      assert.equal(new Set(items.map((item) => item.code)).size, items.length, standard.code);
      for (const item of items) {
        assert.ok(item.statement && item.expectedDeliverable && item.targetRole, `${standard.code} ${item.code}`);
      }
    }
  });

  test('CAT-05 · el Perfil Básico tiene las 67 tareas de GP.1–GP.4 e IS.1–IS.6', () => {
    const sections = BASIC_PROFILE.sections.map((section) => section.code);
    assert.deepEqual(sections, ['GP.1', 'GP.2', 'GP.3', 'GP.4', 'IS.1', 'IS.2', 'IS.3', 'IS.4', 'IS.5', 'IS.6']);
    assert.equal(BASIC_PROFILE.sections.reduce((total, section) => total + section.items.length, 0), 67);
  });

  test('CAT-06 · las normas revisadas por AN/DIS tienen paráfrasis extensa con cita APA', () => {
    const reviewed: Record<string, RegExp> = {
      '29110-4-1': /\(ISO\/IEC, 2018a\)\.$/,
      '29110-5-1-3': /\(ISO\/IEC, 2017\)\.$/,
      '29110-5-3': /\(ISO\/IEC, 2018b\)\.$/,
      '29110-5-6-1': /\(ISO\/IEC, 2014, 2015\)\.$/,
    };
    for (const [code, citation] of Object.entries(reviewed)) {
      const standard = catalog.standards.find((entry) => entry.code === code)!;
      assert.ok(standard.introduction.length >= 450, `${code}: introducción demasiado corta`);
      assert.match(standard.introduction, citation, `${code}: falta la cita APA`);
    }
  });
});
