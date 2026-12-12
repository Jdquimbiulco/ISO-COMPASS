import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { buildEvaluationReport, getEvaluationResults } from '../../src/services/evaluation.service';
import { ReportsService } from '../../src/services/reports.service';
import { buildAndesTechEvaluation } from '../helpers/andestech-fixture';

/**
 * Integración (IS.5): recorre el mismo camino que la ruta /api/reportes/[id]:
 * evaluación cargada → cálculo (RF-09/RF-10) → brechas (RF-12) → reporte (RF-13).
 * Usa las respuestas que crea el seed demostrativo de AndesTech.
 */
describe('Integración · evaluación AndesTech → tablero → reportes', () => {
  const generatedAt = new Date('2026-12-09T15:30:00Z');

  test('INT-01 · línea base: 78,81 % En progreso con 17 brechas', () => {
    const { compliance, gaps } = getEvaluationResults(buildAndesTechEvaluation('lineaBase'));
    assert.equal(compliance.totalItems, 67);
    assert.deepEqual(
      [compliance.compliantCount, compliance.partiallyCompliantCount, compliance.nonCompliantCount, compliance.notApplicableCount],
      [42, 9, 8, 8]
    );
    assert.equal(compliance.percentage, 78.81);
    assert.equal(compliance.statusLabel, 'En progreso');
    assert.equal(gaps.length, 17);
  });

  test('INT-02 · seguimiento: 82,79 % Casi conforme; el historial muestra mejora (RF-14)', () => {
    const before = getEvaluationResults(buildAndesTechEvaluation('lineaBase')).compliance;
    const after = getEvaluationResults(buildAndesTechEvaluation('seguimiento')).compliance;
    assert.equal(after.percentage, 82.79);
    assert.equal(after.statusLabel, 'Casi conforme');
    assert.ok(after.percentage > before.percentage);
  });

  test('INT-03 · el cumplimiento por proceso separa GP e IS (RF-09)', () => {
    const { processes } = getEvaluationResults(buildAndesTechEvaluation('lineaBase'));
    assert.deepEqual(processes.map((process) => process.name), ['GP', 'IS']);
    for (const process of processes) assert.ok(process.percentage > 0 && process.percentage <= 100);
  });

  test('INT-04 · el reporte incluye las 67 filas de detalle con responsable y fecha', () => {
    const report = buildEvaluationReport(buildAndesTechEvaluation('lineaBase'), generatedAt);
    assert.equal(report.items?.length, 67);
    assert.ok(report.items?.every((item) => item.assignedRole && item.date));
    assert.equal(report.evaluatorName, 'Evaluación de calidad');
    assert.match(report.generatedAt ?? '', /2026/);
  });

  test('INT-05 · los tres formatos se generan y coinciden con el tablero', () => {
    const report = buildEvaluationReport(buildAndesTechEvaluation('lineaBase'), generatedAt);
    const book = XLSX.read(new Uint8Array(ReportsService.xlsx(report)), { type: 'array' });
    const summary = XLSX.utils.sheet_to_json<string[]>(book.Sheets.Resumen, { header: 1 });
    assert.ok(summary.some((row) => row[0] === 'Cumplimiento' && row[1] === '78.81%'));
    assert.equal(XLSX.utils.sheet_to_json(book.Sheets['Matriz de brechas']).length, 17);
    assert.ok(ReportsService.csv(report).includes('78.81%'));
    assert.equal(Buffer.from(ReportsService.pdf(report)).subarray(0, 5).toString(), '%PDF-');
  });

  test('INT-06 · una evaluación a medias cuenta los ítems sin calificar en T', () => {
    const { compliance } = getEvaluationResults(buildAndesTechEvaluation('lineaBase', { answered: 10 }));
    assert.equal(compliance.totalItems, 67);
    assert.ok(compliance.percentage < 15);
    assert.equal(compliance.statusLabel, 'En inicio');
  });
});
