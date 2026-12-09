import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ComplianceCalculationResult, GapItem } from '@/core/types';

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
}

const columns = ['Código', 'Práctica', 'Calificación', 'Prioridad', 'Producto esperado', 'Rol', 'Acción de mejora'];

function gapRows(report: EvaluationReportData) {
  return report.gaps.map((gap) => [
    gap.itemCode, gap.statement, gap.value === 'NC' ? 'No cumple' : 'Cumple parcialmente',
    gap.priority, gap.expectedDeliverable, gap.targetRole, gap.suggestedAction,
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
  ];
}

function csvCell(value: string): string {
  const safeValue = /^[\t\r\n]|^\s*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + safeValue.replaceAll('"', '""') + '"';
}

export class ReportsService {
  static csv(report: EvaluationReportData): string {
    const rows = [
      ['Universidad de las Fuerzas Armadas ESPE · ISO-COMPASS'],
      ['Reporte de evaluación académica'],
      ...metadata(report),
      [],
      columns,
      ...gapRows(report),
    ];
    return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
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
      document.text('ISO-COMPASS 2.0', 12, 201);
      document.text(page + ' / ' + total, 285, 201, { align: 'right' });
    }
    return document.output('arraybuffer');
  }
}
