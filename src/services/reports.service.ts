import { EvaluationReport, ReportItem, buildGapCsv } from '@/core/report-builder';
import type { ResponseValue } from '@/core/types';
import { EvaluationData, getEvaluationResults } from '@/services/evaluation.service';
import { generateEvaluationExcel } from '@/services/report-excel';
import { generateEvaluationPdf } from '@/services/report-pdf';

export type LoadedEvaluation = NonNullable<Awaited<ReturnType<typeof EvaluationData.get>>>;

export type ReportFormat = 'pdf' | 'xlsx' | 'csv';

export const REPORT_CONTENT_TYPES: Record<ReportFormat, string> = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv; charset=utf-8',
};

export class ReportsService {
  /** Convierte una evaluación cargada desde la base de datos en el modelo de reporte (M6). */
  static buildReport(evaluation: LoadedEvaluation, generatedAt = new Date()): EvaluationReport {
    const { compliance, processes, gaps } = getEvaluationResults(evaluation);
    const responses = new Map(evaluation.responses.map((response) => [response.itemId, response]));
    const items: ReportItem[] = evaluation.standard.sections.flatMap((section) =>
      section.items.map((item) => {
        const response = responses.get(item.id);
        return {
          sectionCode: section.code,
          sectionName: section.name,
          code: item.code,
          statement: item.statement,
          expectedDeliverable: item.expectedDeliverable,
          targetRole: item.targetRole,
          value: response?.value as ResponseValue | undefined,
          assignedRole: response?.assignedRole,
          observations: response?.observations,
        };
      })
    );

    return {
      evaluationId: evaluation.id,
      organization: {
        name: evaluation.organization.name,
        teamSize: evaluation.organization.teamSize,
        targetProfile: evaluation.organization.targetProfile,
      },
      standard: {
        code: evaluation.standard.code,
        title: evaluation.standard.title,
        shortTitle: evaluation.standard.shortTitle,
      },
      evaluatorName: evaluation.evaluator.name,
      evaluationDate: evaluation.evaluationDate,
      generatedAt,
      compliance,
      processes,
      gaps,
      items,
    };
  }

  static generateExcel(report: EvaluationReport): ArrayBuffer {
    return generateEvaluationExcel(report);
  }

  static generateCsv(report: EvaluationReport): string {
    return buildGapCsv(report);
  }

  static generatePdf(report: EvaluationReport): ArrayBuffer {
    return generateEvaluationPdf(report);
  }

  static generate(report: EvaluationReport, format: ReportFormat): ArrayBuffer | string {
    if (format === 'pdf') return ReportsService.generatePdf(report);
    if (format === 'xlsx') return ReportsService.generateExcel(report);
    return ReportsService.generateCsv(report);
  }
}
