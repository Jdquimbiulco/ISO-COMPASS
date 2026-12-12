import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { ComplianceCalculationResult, GapItem, ResponseValue } from '@/core/types';

/** Fila del detalle por ítem: estado, responsable y fecha de cada apartado (M6). */
export interface ReportItemRow {
  section: string;
  code: string;
  statement: string;
  value: ResponseValue | null;
  assignedRole: string | null;
  date: string;
  observations: string | null;
  evidences: number;
}

export interface EvaluationReportData {
  organizationName: string;
  teamSize: number;
  targetProfile: string;
  standardCode: string;
  standardTitle: string;
  evaluatorName: string;
  evaluationDate: string;
  results: ComplianceCalculationResult;
  gaps: GapItem[];
  /** Fecha y hora en que se generó el archivo. */
  generatedAt?: string;
  /** Detalle por ítem; si falta, el reporte solo incluye resumen y brechas. */
  items?: ReportItemRow[];
}

export type ReportFormat = 'pdf' | 'csv' | 'xlsx';

export const REPORT_CONTENT_TYPES: Record<ReportFormat, string> = {
  pdf: 'application/pdf',
  csv: 'text/csv; charset=utf-8',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const VALUE_LABELS: Record<ResponseValue, string> = {
  C: 'Cumple',
  P: 'Cumple parcialmente',
  NC: 'No cumple',
  NA: 'No aplica',
};

const columns = ['Código', 'Práctica', 'Calificación', 'Prioridad', 'Producto esperado', 'Rol', 'Acción de mejora'];
const detailColumns = ['Apartado', 'Código', 'Práctica', 'Calificación', 'Responsable', 'Fecha', 'Observaciones', 'Evidencias'];

function gapRows(report: EvaluationReportData) {
  // Las brechas totales (prioridad ALTA) se listan antes que las parciales.
  return [...report.gaps]
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === 'ALTA' ? -1 : 1))
    .map((gap) => [
      gap.itemCode, gap.statement, VALUE_LABELS[gap.value],
      gap.priority, gap.expectedDeliverable, gap.targetRole, gap.suggestedAction,
    ]);
}

function detailRows(report: EvaluationReportData) {
  return (report.items ?? []).map((item) => [
    item.section, item.code, item.statement, item.value ? VALUE_LABELS[item.value] : 'Sin calificar',
    item.assignedRole ?? '', item.date, item.observations ?? '', String(item.evidences),
  ]);
}

function metadata(report: EvaluationReportData) {
  const { results } = report;
  return [
    ['Organización', report.organizationName],
    ['Equipo y perfil', report.teamSize + ' personas · ' + report.targetProfile],
    ['Norma', report.standardCode + ' · ' + report.standardTitle],
    ['Fecha de evaluación', report.evaluationDate],
    ['Evaluador', report.evaluatorName],
    ['Cumplimiento', results.percentage + '%'],
    ['Estado de aplicación', results.statusLabel],
    ['Ítems del checklist', String(results.totalItems)],
    ['Ítems no aplicables', String(results.notApplicableCount)],
    ...(report.generatedAt ? [['Fecha de generación', report.generatedAt]] : []),
  ];
}

function csvCell(value: string): string {
  const safeValue = /^[\t\r\n]|^\s*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + safeValue.replaceAll('"', '""') + '"';
}

/** Nombre de archivo ASCII: código de norma, organización y fecha. */
export function reportFileName(report: EvaluationReportData, id: string, format: ReportFormat): string {
  const base = ['ISO-COMPASS', report.standardCode, report.organizationName, id]
    .join('-')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/_?-_?/g, '-')
    .slice(0, 150);
  return base + '.' + format;
}

export class ReportsService {
  static csv(report: EvaluationReportData): string {
    const detail = detailRows(report);
    const rows = [
      ['Universidad de las Fuerzas Armadas ESPE · ISO-COMPASS'],
      ['Reporte de evaluación académica'],
      ...metadata(report),
      [],
      columns,
      ...gapRows(report),
      ...(detail.length ? [[], ['Detalle por ítem'], detailColumns, ...detail] : []),
    ];
    return '﻿' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }

  /** Libro Excel con hojas de resumen, matriz de brechas y detalle por ítem (RF-13). */
  static xlsx(report: EvaluationReportData): ArrayBuffer {
    const workbook = XLSX.utils.book_new();

    const summary = XLSX.utils.aoa_to_sheet([
      ['Universidad de las Fuerzas Armadas ESPE · ISO-COMPASS'],
      ['Reporte de evaluación académica'],
      [],
      ...metadata(report),
    ]);
    summary['!cols'] = [{ wch: 26 }, { wch: 90 }];
    XLSX.utils.book_append_sheet(workbook, summary, 'Resumen');

    const gaps = gapRows(report);
    const gapSheet = XLSX.utils.aoa_to_sheet([columns, ...gaps]);
    gapSheet['!cols'] = [{ wch: 10 }, { wch: 60 }, { wch: 20 }, { wch: 10 }, { wch: 40 }, { wch: 16 }, { wch: 70 }];
    gapSheet['!autofilter'] = { ref: `A1:G${gaps.length + 1}` };
    XLSX.utils.book_append_sheet(workbook, gapSheet, 'Matriz de brechas');

    const detail = detailRows(report);
    if (detail.length) {
      const detailSheet = XLSX.utils.aoa_to_sheet([detailColumns, ...detail]);
      detailSheet['!cols'] = [{ wch: 30 }, { wch: 10 }, { wch: 60 }, { wch: 20 }, { wch: 22 }, { wch: 14 }, { wch: 50 }, { wch: 11 }];
      detailSheet['!autofilter'] = { ref: `A1:H${detail.length + 1}` };
      XLSX.utils.book_append_sheet(workbook, detailSheet, 'Detalle por ítem');
    }

    workbook.Props = {
      Title: 'ISO-COMPASS · ' + report.standardCode + ' · ' + report.organizationName,
      Author: 'ISO-COMPASS 2.0',
    };
    return XLSX.write(workbook, { type: 'array', bookType: 'xlsx', compression: true }) as ArrayBuffer;
  }

  static pdf(report: EvaluationReportData): ArrayBuffer {
    const document = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    document.setProperties({
      title: 'ISO-COMPASS · Reporte de evaluación',
      subject: report.standardCode + ' · ' + report.organizationName,
      creator: 'ISO-COMPASS 2.0',
    });
    const header = () => {
      document.setFont('helvetica', 'bold').setFontSize(11).setTextColor(120, 24, 34);
      document.text('Universidad de las Fuerzas Armadas ESPE', 12, 12);
      document.setFont('helvetica', 'normal').setFontSize(9).setTextColor(70);
      document.text('ISO-COMPASS · Reporte de evaluación académica', 12, 18);
    };
    const tableMargin = { left: 12, right: 12, top: 24, bottom: 16 };
    header();
    autoTable(document, {
      startY: 24,
      margin: tableMargin,
      body: metadata(report),
      theme: 'plain',
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 45 } },
      styles: { fontSize: 9, cellPadding: 2 },
    });
    autoTable(document, {
      margin: tableMargin,
      head: [columns],
      body: report.gaps.length ? gapRows(report) : [['Sin brechas registradas', '', '', '', '', '', '']],
      styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
      headStyles: { fillColor: [120, 24, 34] },
      rowPageBreak: 'avoid',
      didDrawPage: header,
    });
    const total = document.getNumberOfPages();
    for (let page = 1; page <= total; page++) {
      document.setPage(page).setFontSize(8).setTextColor(80);
      document.text('ISO-COMPASS 2.0' + (report.generatedAt ? ' · Generado: ' + report.generatedAt : ''), 12, 201);
      document.text(page + ' / ' + total, 285, 201, { align: 'right' });
    }
    return document.output('arraybuffer');
  }

  static generate(report: EvaluationReportData, format: ReportFormat): ArrayBuffer | string {
    if (format === 'pdf') return ReportsService.pdf(report);
    if (format === 'xlsx') return ReportsService.xlsx(report);
    return ReportsService.csv(report);
  }
}
