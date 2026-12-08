import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCompliance } from '../../src/core/compliance-calculator';
import {
  EvaluationReport,
  GAP_HEADERS,
  buildDetailRows,
  buildGapCsv,
  buildGapRows,
  buildSummaryRows,
  reportFileName,
  sanitizeSpreadsheetCell,
  toCsv,
} from '../../src/core/report-builder';

function sampleReport(overrides: Partial<EvaluationReport> = {}): EvaluationReport {
  return {
    evaluationId: 'eval-1',
    organization: { name: 'Ñandú Software & Cía.', teamSize: 4, targetProfile: 'Perfil Básico' },
    standard: { code: '29110-5-1-2', title: 'Guía del Perfil Básico', shortTitle: 'Perfil Básico (2011)' },
    evaluatorName: 'Evaluadora Demo',
    evaluationDate: new Date('2026-11-27T15:00:00Z'),
    generatedAt: new Date('2026-12-07T17:30:00Z'),
    compliance: calculateCompliance([{ value: 'C' }, { value: 'P' }, { value: 'NC' }], 3),
    processes: [{ name: 'GP', percentage: 50 }],
    gaps: [
      {
        itemId: 'a', itemCode: 'GP.1.9', statement: 'Riesgos, "con comillas"', expectedDeliverable: 'Registro de riesgos',
        targetRole: 'GP', value: 'P', gapType: 'BRECHA_PARCIAL', priority: 'MEDIA', suggestedAction: 'Completar',
      },
      {
        itemId: 'b', itemCode: 'GP.3.3', statement: 'Cambios', expectedDeliverable: 'Solicitud de cambio',
        targetRole: 'GP', value: 'NC', gapType: 'BRECHA_TOTAL', priority: 'ALTA', suggestedAction: 'Implementar',
      },
    ],
    items: [
      {
        sectionCode: 'GP.1', sectionName: 'Planificación', code: 'GP.1.1', statement: 'Enunciado',
        expectedDeliverable: 'Enunciado revisado', targetRole: 'GP', value: 'C', assignedRole: 'Gestor', observations: '=HYPERLINK("x")',
      },
      {
        sectionCode: 'GP.1', sectionName: 'Planificación', code: 'GP.1.2', statement: 'Entrega',
        expectedDeliverable: 'Instrucciones', targetRole: 'GP',
      },
    ],
    ...overrides,
  };
}

describe('report-builder · datos de los reportes (M6 · RF-13)', () => {
  test('RP-01 · la matriz de brechas ordena primero la prioridad alta', () => {
    const rows = buildGapRows(sampleReport());
    assert.deepEqual(rows.map((row) => row[0]), ['GP.3.3', 'GP.1.9']);
    assert.deepEqual(rows[0].slice(2, 4), ['No cumple', 'Alta']);
    assert.equal(rows[0].length, GAP_HEADERS.length);
  });

  test('RP-02 · el detalle marca los ítems sin calificar', () => {
    const rows = buildDetailRows(sampleReport());
    assert.equal(rows[0][3], 'Cumple');
    assert.equal(rows[1][3], 'Sin calificar');
    assert.equal(rows[1][4], '');
  });

  test('RP-03 · el resumen incluye organización, evaluador, porcentaje y estado', () => {
    const summary = Object.fromEntries(buildSummaryRows(sampleReport()));
    assert.equal(summary['Organización evaluada'], 'Ñandú Software & Cía.');
    assert.equal(summary['Evaluador responsable'], 'Evaluadora Demo');
    assert.equal(summary['Cumplimiento de la norma'], '50.00 %');
    assert.equal(summary['Estado de aplicación'], 'En progreso');
    assert.equal(summary['Ítems evaluados'], '3 de 3');
    assert.equal(summary['Cumplimiento Gestión del Proyecto (GP)'], '50.00 %');
  });
});

describe('CSV seguro para Excel', () => {
  test('RP-04 · empieza con BOM UTF-8 y usa saltos CRLF', () => {
    const csv = toCsv([['a', 'b'], ['c', 'd']]);
    assert.ok(csv.startsWith('﻿'));
    assert.equal(csv, '﻿a,b\r\nc,d\r\n');
  });

  test('RP-05 · escapa comas, comillas y saltos de línea (RFC 4180)', () => {
    assert.equal(toCsv([['uno, dos', 'dice "hola"', 'línea\nnueva']]), '﻿"uno, dos","dice ""hola""","línea\nnueva"\r\n');
  });

  test('RP-06 · neutraliza fórmulas para evitar inyección CSV', () => {
    for (const dangerous of ['=1+1', '+SUM(A1)', '-2', '@cmd']) {
      assert.equal(sanitizeSpreadsheetCell(dangerous), `'${dangerous}`);
    }
    assert.equal(sanitizeSpreadsheetCell('Texto normal'), 'Texto normal');
    assert.ok(!toCsv([['=HYPERLINK("x")']]).includes('﻿=HYPERLINK'));
  });

  test('RP-07 · el CSV de brechas contiene encabezados y todas las brechas', () => {
    const csv = buildGapCsv(sampleReport());
    assert.match(csv, /Matriz de brechas ISO\/IEC 29110/);
    assert.match(csv, /Código,Práctica evaluada,Calificación,Prioridad/);
    assert.match(csv, /GP\.3\.3,Cambios,No cumple,Alta/);
    assert.match(csv, /"Riesgos, ""con comillas"""/);
  });

  test('RP-08 · el nombre de archivo es ASCII y sin caracteres peligrosos', () => {
    const name = reportFileName(sampleReport(), 'pdf');
    assert.equal(name, 'ISO29110_29110_5_1_2_Nandu_Software_Cia_2026-11-27.pdf');
    assert.match(name, /^[\x20-\x7E]+$/);
  });
});
