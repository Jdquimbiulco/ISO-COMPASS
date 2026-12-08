import { ComplianceCalculationResult, GapItem, ResponseValue } from './types';

/**
 * Datos de una evaluación ya calculados y listos para exportar (M6 · RF-13 / RF-14).
 * Es independiente de Prisma, de React y de las librerías de PDF/Excel.
 */
export interface EvaluationReport {
  evaluationId: string;
  organization: { name: string; teamSize: number; targetProfile: string };
  standard: { code: string; title: string; shortTitle: string };
  evaluatorName: string;
  evaluationDate: Date;
  generatedAt: Date;
  compliance: ComplianceCalculationResult;
  processes: Array<{ name: string; percentage: number }>;
  gaps: GapItem[];
  items: ReportItem[];
}

export interface ReportItem {
  sectionCode: string;
  sectionName: string;
  code: string;
  statement: string;
  expectedDeliverable: string;
  targetRole: string;
  value?: ResponseValue;
  assignedRole?: string | null;
  observations?: string | null;
}

export const VALUE_LABELS: Record<ResponseValue, string> = {
  C: 'Cumple',
  P: 'Cumple parcialmente',
  NC: 'No cumple',
  NA: 'No aplica',
};

export const PROCESS_LABELS: Record<string, string> = {
  GP: 'Gestión del Proyecto',
  IS: 'Implementación de Software',
};

export const GAP_HEADERS = [
  'Código',
  'Práctica evaluada',
  'Calificación',
  'Prioridad',
  'Producto de trabajo esperado',
  'Rol responsable',
  'Acción de mejora recomendada',
] as const;

export const DETAIL_HEADERS = [
  'Sección',
  'Código',
  'Práctica evaluada',
  'Calificación',
  'Responsable en la VSE',
  'Observaciones',
  'Producto de trabajo esperado',
  'Rol sugerido',
] as const;

const TIME_ZONE = 'America/Guayaquil';

export function formatReportDate(date: Date, withTime = false): string {
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'long',
    timeStyle: withTime ? 'short' : undefined,
    timeZone: TIME_ZONE,
  }).format(date);
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(2)} %`;
}

/** Filas de la matriz de brechas (ítems NC primero, luego P), sin encabezado. */
export function buildGapRows(report: EvaluationReport): string[][] {
  return [...report.gaps]
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === 'ALTA' ? -1 : 1))
    .map((gap) => [
      gap.itemCode,
      gap.statement,
      VALUE_LABELS[gap.value],
      gap.priority === 'ALTA' ? 'Alta' : 'Media',
      gap.expectedDeliverable,
      gap.targetRole,
      gap.suggestedAction,
    ]);
}

/** Detalle completo de los ítems de la evaluación, en el orden de la norma. */
export function buildDetailRows(report: EvaluationReport): string[][] {
  return report.items.map((item) => [
    `${item.sectionCode} · ${item.sectionName}`,
    item.code,
    item.statement,
    item.value ? VALUE_LABELS[item.value] : 'Sin calificar',
    item.assignedRole ?? '',
    item.observations ?? '',
    item.expectedDeliverable,
    item.targetRole,
  ]);
}

/** Bloque de datos generales que encabeza los reportes. */
export function buildSummaryRows(report: EvaluationReport): string[][] {
  const { compliance } = report;
  const graded = compliance.compliantCount + compliance.partiallyCompliantCount
    + compliance.nonCompliantCount + compliance.notApplicableCount;
  return [
    ['Organización evaluada', report.organization.name],
    ['Tamaño del equipo', `${report.organization.teamSize} personas`],
    ['Perfil objetivo', report.organization.targetProfile],
    ['Norma aplicada', `ISO/IEC ${report.standard.code} · ${report.standard.shortTitle}`],
    ['Evaluador responsable', report.evaluatorName],
    ['Fecha de evaluación', formatReportDate(report.evaluationDate)],
    ['Fecha de emisión del reporte', formatReportDate(report.generatedAt, true)],
    ['Cumplimiento de la norma', formatPercentage(compliance.percentage)],
    ['Estado de aplicación', compliance.statusLabel],
    ['Interpretación', compliance.interpretation],
    ['Ítems evaluados', `${graded} de ${compliance.totalItems}`],
    ['Cumple / Parcial / No cumple / No aplica', [
      compliance.compliantCount, compliance.partiallyCompliantCount,
      compliance.nonCompliantCount, compliance.notApplicableCount,
    ].join(' / ')],
    ...report.processes.map((process) => [
      `Cumplimiento ${PROCESS_LABELS[process.name] ?? process.name} (${process.name})`,
      formatPercentage(process.percentage),
    ]),
  ];
}

/**
 * Neutraliza celdas que una hoja de cálculo interpretaría como fórmula
 * (inyección CSV / DDE): las observaciones las escribe el usuario.
 */
export function sanitizeSpreadsheetCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function escapeCsvCell(value: string): string {
  const safe = sanitizeSpreadsheetCell(value);
  return /[",;\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * Serializa filas a CSV (RFC 4180) con BOM UTF-8 y saltos CRLF para que Excel
 * abra correctamente las tildes y la ñ.
 */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string | number>>): string {
  const body = rows.map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(',')).join('\r\n');
  return `﻿${body}\r\n`;
}

/** CSV de la matriz de brechas: datos generales + tabla de brechas. */
export function buildGapCsv(report: EvaluationReport): string {
  return toCsv([
    ['ISO-COMPASS · Matriz de brechas ISO/IEC 29110'],
    ...buildSummaryRows(report),
    [],
    [...GAP_HEADERS],
    ...buildGapRows(report),
  ]);
}

/** Nombre de archivo seguro (ASCII) para las descargas. */
export function reportFileName(report: EvaluationReport, extension: 'pdf' | 'xlsx' | 'csv'): string {
  const slug = (text: string) => text
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'reporte';
  const date = report.evaluationDate.toISOString().slice(0, 10);
  return `ISO29110_${slug(report.standard.code)}_${slug(report.organization.name)}_${date}.${extension}`;
}
