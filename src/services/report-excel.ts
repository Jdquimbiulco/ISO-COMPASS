import * as XLSX from 'xlsx';
import {
  DETAIL_HEADERS,
  EvaluationReport,
  GAP_HEADERS,
  buildDetailRows,
  buildGapRows,
  buildSummaryRows,
  sanitizeSpreadsheetCell,
} from '@/core/report-builder';

/** Libro Excel con tres hojas: resumen, matriz de brechas y detalle por ítem. */
export function generateEvaluationExcel(report: EvaluationReport): ArrayBuffer {
  const clean = (rows: string[][]) => rows.map((row) => row.map(sanitizeSpreadsheetCell));
  const workbook = XLSX.utils.book_new();

  const summary = XLSX.utils.aoa_to_sheet([
    ['Universidad de las Fuerzas Armadas ESPE · ISO-COMPASS'],
    ['Reporte de evaluación de cumplimiento ISO/IEC 29110'],
    [],
    ...clean(buildSummaryRows(report)),
  ]);
  summary['!cols'] = [{ wch: 42 }, { wch: 90 }];
  XLSX.utils.book_append_sheet(workbook, summary, 'Resumen');

  const gapRows = buildGapRows(report);
  const gaps = XLSX.utils.aoa_to_sheet([[...GAP_HEADERS], ...clean(gapRows)]);
  gaps['!cols'] = [{ wch: 10 }, { wch: 60 }, { wch: 20 }, { wch: 10 }, { wch: 40 }, { wch: 16 }, { wch: 70 }];
  gaps['!autofilter'] = { ref: `A1:G${gapRows.length + 1}` };
  XLSX.utils.book_append_sheet(workbook, gaps, 'Matriz de brechas');

  const detailRows = buildDetailRows(report);
  const detail = XLSX.utils.aoa_to_sheet([[...DETAIL_HEADERS], ...clean(detailRows)]);
  detail['!cols'] = [{ wch: 34 }, { wch: 10 }, { wch: 60 }, { wch: 20 }, { wch: 24 }, { wch: 60 }, { wch: 40 }, { wch: 14 }];
  detail['!autofilter'] = { ref: `A1:H${detailRows.length + 1}` };
  XLSX.utils.book_append_sheet(workbook, detail, 'Detalle por ítem');

  workbook.Props = {
    Title: `Reporte ISO/IEC ${report.standard.code} · ${report.organization.name}`,
    Author: 'ISO-COMPASS',
    CreatedDate: report.generatedAt,
  };
  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx', compression: true }) as ArrayBuffer;
}
