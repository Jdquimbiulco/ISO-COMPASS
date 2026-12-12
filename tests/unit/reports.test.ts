import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { calculateCompliance } from '../../src/core/compliance-calculator';
import { ReportsService, REPORT_CONTENT_TYPES, reportFileName, type EvaluationReportData } from '../../src/services/reports.service';

function sampleReport(overrides: Partial<EvaluationReportData> = {}): EvaluationReportData {
  return {
    organizationName: 'Ñandú Software',
    teamSize: 4,
    targetProfile: 'Perfil Básico',
    standardCode: '29110-5-1-2',
    standardTitle: 'Guía del Perfil Básico',
    evaluatorName: 'Evaluación de calidad',
    evaluationDate: '27 nov 2026',
    generatedAt: '9 dic 2026, 10:30',
    results: calculateCompliance([{ value: 'C' }, { value: 'P' }, { value: 'NC' }], 3),
    gaps: [
      { itemId: 'b', itemCode: 'IS.2.1', statement: 'Parcial', expectedDeliverable: 'Requisitos', targetRole: 'AN', value: 'P', gapType: 'BRECHA_PARCIAL', priority: 'MEDIA', suggestedAction: 'Completar' },
      { itemId: 'a', itemCode: 'GP.1.1', statement: '=HYPERLINK("x")', expectedDeliverable: 'Plan', targetRole: 'GP', value: 'NC', gapType: 'BRECHA_TOTAL', priority: 'ALTA', suggestedAction: 'Implementar' },
    ],
    items: [
      { section: 'GP.1 · Planificación', code: 'GP.1.1', statement: 'Plan', value: 'NC', assignedRole: 'GP', date: '27 nov 2026', observations: '@nota', evidences: 0 },
      { section: 'IS.2 · Requisitos', code: 'IS.2.1', statement: 'Requisitos', value: 'P', assignedRole: 'AN', date: '27 nov 2026', observations: null, evidences: 1 },
      { section: 'IS.2 · Requisitos', code: 'IS.2.2', statement: 'Validación', value: null, assignedRole: null, date: '', observations: null, evidences: 0 },
    ],
    ...overrides,
  };
}

describe('Reportes M6 · PDF, Excel y CSV (RF-13)', () => {
  test('RP-01 · el PDF es un documento válido', () => {
    const bytes = Buffer.from(ReportsService.pdf(sampleReport()));
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    assert.ok(bytes.length > 2000);
  });

  test('RP-02 · el Excel tiene resumen, matriz de brechas y detalle por ítem', () => {
    const book = XLSX.read(new Uint8Array(ReportsService.xlsx(sampleReport())), { type: 'array' });
    assert.deepEqual(book.SheetNames, ['Resumen', 'Matriz de brechas', 'Detalle por ítem']);
    const summary = XLSX.utils.sheet_to_json<string[]>(book.Sheets.Resumen, { header: 1 });
    assert.ok(summary.some((row) => row[0] === 'Evaluador' && row[1] === 'Evaluación de calidad'));
    assert.ok(summary.some((row) => row[0] === 'Fecha de generación'));
    assert.equal(book.Sheets['Matriz de brechas']['!autofilter']?.ref, 'A1:G3');
  });

  test('RP-03 · la matriz de brechas lista primero las de prioridad ALTA', () => {
    const book = XLSX.read(new Uint8Array(ReportsService.xlsx(sampleReport())), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json<string[]>(book.Sheets['Matriz de brechas'], { header: 1 });
    assert.deepEqual(rows.slice(1).map((row) => row[3]), ['ALTA', 'MEDIA']);
  });

  test('RP-04 · el detalle registra responsable, fecha y los ítems sin calificar', () => {
    const book = XLSX.read(new Uint8Array(ReportsService.xlsx(sampleReport())), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(book.Sheets['Detalle por ítem']);
    assert.equal(rows[0].Responsable, 'GP');
    assert.equal(rows[0].Fecha, '27 nov 2026');
    assert.equal(rows[2]['Calificación'], 'Sin calificar');
  });

  test('RP-05 · en Excel el texto que empieza con = se guarda como texto, no como fórmula', () => {
    const book = XLSX.read(new Uint8Array(ReportsService.xlsx(sampleReport())), { type: 'array', cellFormula: true });
    const cell = book.Sheets['Matriz de brechas'].B2;
    assert.equal(cell.t, 's');
    assert.equal(cell.f, undefined);
  });

  test('RP-06 · el CSV lleva BOM, CRLF y neutraliza fórmulas en todas sus filas', () => {
    const csv = ReportsService.csv(sampleReport());
    assert.ok(csv.startsWith('﻿'));
    assert.ok(csv.includes('\r\n'));
    assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
    assert.ok(csv.includes(`"'@nota"`));
    assert.ok(csv.includes('"Detalle por ítem"'));
  });

  test('RP-07 · sin detalle por ítem el reporte sigue siendo válido', () => {
    const report = sampleReport({ items: undefined, generatedAt: undefined, gaps: [] });
    const book = XLSX.read(new Uint8Array(ReportsService.xlsx(report)), { type: 'array' });
    assert.deepEqual(book.SheetNames, ['Resumen', 'Matriz de brechas']);
    assert.ok(!ReportsService.csv(report).includes('Detalle por ítem'));
  });

  test('RP-08 · el nombre del archivo es ASCII y conserva la extensión', () => {
    const name = reportFileName(sampleReport(), 'eval-01', 'xlsx');
    assert.match(name, /^[A-Za-z0-9._-]+\.xlsx$/);
    assert.ok(name.includes('Nandu_Software'));
  });

  test('RP-09 · generate() responde con el tipo de contenido de cada formato', () => {
    assert.equal(typeof ReportsService.generate(sampleReport(), 'csv'), 'string');
    assert.ok(ReportsService.generate(sampleReport(), 'pdf') instanceof ArrayBuffer);
    assert.ok(ReportsService.generate(sampleReport(), 'xlsx') instanceof ArrayBuffer);
    assert.deepEqual(Object.keys(REPORT_CONTENT_TYPES).sort(), ['csv', 'pdf', 'xlsx']);
  });
});
