import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  EvaluationReport,
  PROCESS_LABELS,
  buildGapRows,
  formatPercentage,
  formatReportDate,
} from '@/core/report-builder';

type RGB = [number, number, number];

const BRAND: RGB = [167, 24, 61];       // brand-600 del rediseño
const BRAND_DARK: RGB = [89, 16, 39];   // brand-900
const BRAND_SOFT: RGB = [255, 242, 245]; // brand-50
const TEXT: RGB = [38, 28, 33];
const MUTED: RGB = [110, 98, 104];
const STATUS_COLORS: Record<string, RGB> = {
  NOT_STARTED: [100, 116, 139],
  INITIAL: [220, 38, 38],
  IN_PROGRESS: [217, 119, 6],
  NEARLY_CONFORMANT: [37, 99, 235],
  CONFORMANT: [22, 163, 74],
};

const MARGIN = 16;
const HEADER_HEIGHT = 30;

type DocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

/** Membrete institucional que se repite en cada página. */
function drawLetterhead(doc: jsPDF) {
  const width = doc.internal.pageSize.getWidth();
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, width, HEADER_HEIGHT - 6, 'F');
  doc.setFillColor(...BRAND_DARK);
  doc.rect(0, HEADER_HEIGHT - 6, width, 1.6, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('UNIVERSIDAD DE LAS FUERZAS ARMADAS ESPE', MARGIN, 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Departamento de Ciencias de la Computación · Aseguramiento de la Calidad del Software', MARGIN, 16);
  doc.text('ISO-COMPASS · Sistema de apoyo para la familia ISO/IEC 29110', MARGIN, 20.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('REPORTE FORMAL', width - MARGIN, 10.5, { align: 'right' });
}

function drawFooter(doc: jsPDF, report: EvaluationReport, page: number, pages: number) {
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  doc.setDrawColor(235, 210, 218);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, height - 14, width - MARGIN, height - 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(
    `Generado por ISO-COMPASS el ${formatReportDate(report.generatedAt, true)} · Evaluación ${report.evaluationId}`,
    MARGIN, height - 9
  );
  doc.text(`Página ${page} de ${pages}`, width - MARGIN, height - 9, { align: 'right' });
}

function sectionTitle(doc: jsPDF, text: string, y: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...BRAND);
  doc.text(text, MARGIN, y);
  return y + 3;
}

/** Garantiza espacio libre antes de dibujar un bloque; si no alcanza, abre otra página. */
function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  const limit = doc.internal.pageSize.getHeight() - 22;
  if (y + needed <= limit) return y;
  doc.addPage();
  return HEADER_HEIGHT + 8;
}

/**
 * Genera el dictamen formal en PDF (M6 · RF-13): membrete ESPE, datos generales,
 * resultado, cumplimiento por proceso, matriz de brechas y firmas.
 */
export function generateEvaluationPdf(report: EvaluationReport): ArrayBuffer {
  const doc: DocWithTable = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const width = doc.internal.pageSize.getWidth();
  const contentWidth = width - MARGIN * 2;
  const { compliance } = report;

  doc.setProperties({
    title: `Reporte ISO/IEC ${report.standard.code} · ${report.organization.name}`,
    subject: 'Reporte de evaluación de cumplimiento ISO/IEC 29110',
    author: 'ISO-COMPASS · Universidad de las Fuerzas Armadas ESPE',
    creator: 'ISO-COMPASS',
  });

  const tableDefaults = {
    margin: { top: HEADER_HEIGHT + 6, left: MARGIN, right: MARGIN, bottom: 20 },
    styles: { font: 'helvetica', fontSize: 8.5, textColor: TEXT, cellPadding: 1.8, lineColor: [235, 220, 226] as RGB, lineWidth: 0.2 },
    headStyles: { fillColor: BRAND, textColor: [255, 255, 255] as RGB, fontStyle: 'bold' as const },
    alternateRowStyles: { fillColor: BRAND_SOFT },
  };

  // Título
  let y = HEADER_HEIGHT + 8;
  doc.setTextColor(...TEXT);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Reporte de evaluación de cumplimiento', MARGIN, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...MUTED);
  const titleLines = doc.splitTextToSize(`ISO/IEC ${report.standard.code} · ${report.standard.title}`, contentWidth);
  doc.text(titleLines, MARGIN, y);
  y += titleLines.length * 4.2 + 4;

  // Datos generales
  y = sectionTitle(doc, '1. Datos de la evaluación', y);
  autoTable(doc, {
    ...tableDefaults,
    startY: y,
    theme: 'grid',
    body: [
      ['Organización evaluada', report.organization.name],
      ['Tamaño del equipo', `${report.organization.teamSize} personas`],
      ['Perfil objetivo', report.organization.targetProfile],
      ['Norma aplicada', `ISO/IEC ${report.standard.code} · ${report.standard.shortTitle}`],
      ['Evaluador responsable', report.evaluatorName],
      ['Fecha de evaluación', formatReportDate(report.evaluationDate)],
    ],
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52, fillColor: BRAND_SOFT } },
    alternateRowStyles: {},
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // Resultado global
  y = ensureSpace(doc, y, 40);
  y = sectionTitle(doc, '2. Resultado global', y);
  const boxTop = y + 1;
  doc.setFillColor(...BRAND_SOFT);
  doc.setDrawColor(...BRAND);
  doc.roundedRect(MARGIN, boxTop, contentWidth, 26, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(...BRAND);
  doc.text(formatPercentage(compliance.percentage), MARGIN + 6, boxTop + 13);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text('Cumplimiento de la norma', MARGIN + 6, boxTop + 19.5);

  const statusColor = STATUS_COLORS[compliance.status] ?? BRAND;
  const pillX = MARGIN + 62;
  doc.setFillColor(...statusColor);
  doc.roundedRect(pillX, boxTop + 5, 34, 7, 3.5, 3.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(compliance.statusLabel, pillX + 17, boxTop + 9.6, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT);
  doc.setFontSize(8.5);
  doc.text(doc.splitTextToSize(compliance.interpretation, contentWidth - 70), pillX, boxTop + 17);

  y = boxTop + 31;
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(
    `Fórmula: Cumplimiento = [(C + 0,5 × P) / (T - NA)] × 100 = [(${compliance.compliantCount} + 0,5 × ${compliance.partiallyCompliantCount}) / (${compliance.totalItems} - ${compliance.notApplicableCount})] × 100`,
    MARGIN, y
  );
  y += 7;

  // Distribución y procesos
  y = ensureSpace(doc, y, 45);
  y = sectionTitle(doc, '3. Distribución de calificaciones y cumplimiento por proceso', y);
  const graded = compliance.compliantCount + compliance.partiallyCompliantCount
    + compliance.nonCompliantCount + compliance.notApplicableCount;
  autoTable(doc, {
    ...tableDefaults,
    startY: y,
    head: [['Cumple (C)', 'Parcial (P)', 'No cumple (NC)', 'No aplica (NA)', 'Sin calificar', 'Total']],
    body: [[
      compliance.compliantCount, compliance.partiallyCompliantCount, compliance.nonCompliantCount,
      compliance.notApplicableCount, compliance.totalItems - graded, compliance.totalItems,
    ]],
    styles: { ...tableDefaults.styles, halign: 'center' },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 4;
  if (report.processes.length) {
    autoTable(doc, {
      ...tableDefaults,
      startY: y,
      head: [['Proceso', 'Cumplimiento']],
      body: report.processes.map((process) => [
        `${PROCESS_LABELS[process.name] ?? process.name} (${process.name})`,
        formatPercentage(process.percentage),
      ]),
      columnStyles: { 1: { halign: 'right', cellWidth: 40 } },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 8;
  } else {
    y += 4;
  }

  // Matriz de brechas
  y = ensureSpace(doc, y, 30);
  y = sectionTitle(doc, `4. Matriz de brechas y acciones de mejora (${report.gaps.length})`, y);
  const gapRows = buildGapRows(report);
  if (gapRows.length) {
    autoTable(doc, {
      ...tableDefaults,
      startY: y,
      head: [['Código', 'Práctica evaluada', 'Calificación', 'Prioridad', 'Acción de mejora recomendada']],
      body: gapRows.map(([code, statement, value, priority, , , action]) => [code, statement, value, priority, action]),
      styles: { ...tableDefaults.styles, fontSize: 7.5, valign: 'top' },
      rowPageBreak: 'avoid',
      columnStyles: {
        0: { cellWidth: 16, fontStyle: 'bold' },
        1: { cellWidth: 58 },
        2: { cellWidth: 24 },
        3: { cellWidth: 16 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 3) {
          data.cell.styles.textColor = data.cell.raw === 'Alta' ? [185, 28, 28] : [180, 83, 9];
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 10;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...TEXT);
    doc.text('No se registraron brechas: no hay ítems calificados como No cumple o Cumple parcialmente.', MARGIN, y + 4);
    y += 12;
  }

  // Firmas
  y = ensureSpace(doc, y, 42);
  y = sectionTitle(doc, '5. Firmas de responsabilidad', y);
  const signatureWidth = (contentWidth - 20) / 2;
  const lineY = y + 22;
  doc.setDrawColor(...TEXT);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, lineY, MARGIN + signatureWidth, lineY);
  doc.line(MARGIN + signatureWidth + 20, lineY, width - MARGIN, lineY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT);
  doc.text(report.evaluatorName, MARGIN + signatureWidth / 2, lineY + 5, { align: 'center' });
  doc.text('Representante de la organización', MARGIN + signatureWidth * 1.5 + 20, lineY + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text('Evaluador responsable', MARGIN + signatureWidth / 2, lineY + 9, { align: 'center' });
  doc.text(report.organization.name, MARGIN + signatureWidth * 1.5 + 20, lineY + 9, { align: 'center' });

  // Nota de derechos de autor
  y = ensureSpace(doc, lineY + 16, 14);
  doc.setFontSize(7);
  doc.text(
    doc.splitTextToSize(
      'Las normas ISO/IEC 29110 están protegidas por derechos de autor de ISO e IEC. Este reporte solo usa paráfrasis propias de las prácticas evaluadas y remite a las fuentes oficiales para su consulta completa.',
      contentWidth
    ),
    MARGIN, y
  );

  // Membrete y pie en todas las páginas
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    drawLetterhead(doc);
    drawFooter(doc, report, page, pages);
  }

  return doc.output('arraybuffer');
}
