import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTERS, FOUNDATION_PARTS, PROFILE_ROADMAP, SPECIALIZED_GUIDES, chapterAnchor, chapterFor,
} from '../../src/data/standard-chapters';
import { catalog } from '../helpers/andestech-fixture';

describe('Biblioteca · capítulos y mapa de la familia (M1, RF-01, RF-03)', () => {
  test('MAP-01 · cada parte del catálogo pertenece a un capítulo', () => {
    for (const standard of catalog.standards) assert.ok(chapterFor(standard.category), standard.code);
  });

  test('MAP-02 · los capítulos siguen el orden 1 a 5 y cubren los tipos de documento de RF-01', () => {
    assert.deepEqual(CHAPTERS.map((chapter) => chapter.number), [1, 2, 3, 4, 5]);
    assert.deepEqual(new Set(CHAPTERS.map((chapter) => chapter.category)),
      new Set(['OVERVIEW', 'FRAMEWORK', 'SPECIFICATIONS', 'GUIDELINES', 'ASSESSMENT']));
  });

  test('MAP-03 · el mapa por perfiles incluye las 14 partes, cada una una sola vez', () => {
    const mapped = [...PROFILE_ROADMAP, ...SPECIALIZED_GUIDES, ...FOUNDATION_PARTS];
    assert.equal(new Set(mapped).size, mapped.length);
    assert.deepEqual(new Set(mapped), new Set(catalog.standards.map((standard) => standard.code)));
  });

  test('MAP-04 · la ruta de perfiles va de Entrada a Avanzado', () => {
    assert.deepEqual(PROFILE_ROADMAP, ['29110-5-1-1', '29110-5-1-2', '29110-5-1-3', '29110-5-1-4']);
  });

  test('MAP-05 · las anclas de capítulo son estables y válidas para un enlace', () => {
    assert.equal(chapterAnchor('ISO/IEC 29110', 'GUIDELINES'), 'iso-iec-29110-guidelines');
    assert.match(chapterAnchor('ISO 9001', 'OVERVIEW'), /^[a-z0-9-]+$/);
  });
});
