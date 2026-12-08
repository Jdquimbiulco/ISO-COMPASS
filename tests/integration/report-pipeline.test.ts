import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { getEvaluationResults } from '../../src/services/evaluation.service';
import { ReportsService } from '../../src/services/reports.service';
import { buildAndesTechEvaluation } from '../helpers/andestech-fixture';

/**
 * Integración: evaluación (forma de EvaluationData.get) → cálculo → brechas →
 * modelo de reporte → PDF, Excel y CSV. No requiere base de datos.
 */
describe('Integración · evaluación → reportes PDF, Excel y CSV (M5 + M6)', () => {
  const evaluation = buildAndesTechEvaluation();
  const report = ReportsService.buildReport(evaluation as never, new Date('2026-12-07T17:30:00Z'));

  test('INT-01 · el tablero y el reporte calculan el mismo resultado', () => {
    const { compliance, processes } = getEvaluationResults(evaluation as never);
    assert.equal(compliance.percentage, 78.91);
    assert.equal(report.compliance.percentage, compliance.percentage);
    assert.deepEqual(report.processes, processes);
    assert.deepEqual(processes.map((process) => process.name), ['GP', 'IS']);
  });

  test('INT-02 · el reporte lista 20 brechas (7 NC de prioridad alta y 13 P)', () => {
    assert.equal(report.gaps.length, 20);
    assert.equal(report.gaps.filter((gap) => gap.priority === 'ALTA').length, 7);
    assert.equal(report.items.length, 67);
    assert.equal(report.evaluatorName, 'Ing. Evaluador Calidad');
  });

  test('INT-03 · genera un PDF válido con varias páginas', () => {
    const pdf = Buffer.from(ReportsService.generatePdf(report));
    assert.equal(pdf.subarray(0, 5).toString('latin1'), '%PDF-');
    assert.ok(pdf.length > 5000, `PDF demasiado pequeño: ${pdf.length} bytes`);
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? [];
    assert.ok(pages.length >= 2, `se esperaban al menos 2 páginas, hay ${pages.length}`);
  });

  test('INT-04 · genera un Excel con resumen, matriz de brechas y detalle', () => {
    const workbook = XLSX.read(new Uint8Array(ReportsService.generateExcel(report)), { type: 'array' });
    assert.deepEqual(workbook.SheetNames, ['Resumen', 'Matriz de brechas', 'Detalle por ítem']);
    const gaps = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets['Matriz de brechas'], { header: 1 });
    assert.equal(gaps.length, 21); // encabezado + 20 brechas
    assert.equal(gaps[1][3], 'Alta');
    const detail = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets['Detalle por ítem'], { header: 1 });
    assert.equal(detail.length, 68); // encabezado + 67 ítems
  });

  test('INT-05 · genera el CSV de brechas con todas las filas', () => {
    const csv = ReportsService.generateCsv(report);
    assert.ok(csv.startsWith('﻿'));
    assert.match(csv, /AndesTech Solutions \(VSE Piloto\)/);
    assert.match(csv, /78\.91 %/);
    const gapLines = csv.split('\r\n').filter((line) => /^(GP|IS)\.\d+\.\d+,/.test(line));
    assert.equal(gapLines.length, 20);
  });

  test('INT-06 · una evaluación parcial deja ítems sin calificar en el reporte', () => {
    const partial = ReportsService.buildReport(
      buildAndesTechEvaluation({ only: ['GP.1.1', 'GP.1.2', 'GP.3.3', 'GP.2.6'] }) as never
    );
    assert.equal(partial.compliance.totalItems, 67);
    assert.equal(partial.compliance.percentage, 3.03); // (2 C) / (67 − 1 NA) × 100
    assert.equal(partial.compliance.status, 'INITIAL');
    assert.equal(partial.items.filter((item) => !item.value).length, 63);
    assert.equal(Buffer.from(ReportsService.generatePdf(partial)).subarray(0, 5).toString('latin1'), '%PDF-');
  });
});
