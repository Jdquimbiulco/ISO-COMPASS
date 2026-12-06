import { standardsSeedData } from '@/data/standards-data';
import {
  DOCUMENT_GROUP_BY_CATEGORY,
  STANDARD_RELATIONS,
  StandardCategoryKey,
} from '@/data/standard-relations';

export interface StandardSummary {
  id: string;
  familyCode?: string;
  code: string;
  title: string;
  shortTitle: string;
  edition: string;
  category: StandardCategoryKey;
  chapterNumber: number;
  targetAudience: string;
  purpose: string;
  introduction: string;
  accessType: 'FREE' | 'ISO_PAID' | 'INSTITUTIONAL';
  officialUrl: string;
  sectionCount: number;
  itemCount: number;
  relatedProfiles: string[];
  searchText: string;
}

export interface RelatedStandardLink {
  code: string;
  shortTitle: string;
  title: string;
  category: StandardCategoryKey;
}

function buildSearchText(std: any, groupTitle: string, relatedProfiles: string[]): string {
  const sectionText = (std.sections || [])
    .map((sec: any) => {
      const itemsText = (sec.items || [])
        .map((it: any) => `${it.code} ${it.statement} ${it.expectedDeliverable} ${it.targetRole}`)
        .join(' ');
      return `${sec.code} ${sec.name} ${itemsText}`;
    })
    .join(' ');

  return [
    std.code,
    std.title,
    std.shortTitle,
    std.edition,
    groupTitle,
    std.targetAudience,
    std.purpose,
    std.introduction,
    relatedProfiles.join(' '),
    sectionText,
  ]
    .join(' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export class StandardsService {
  /**
   * Obtiene todas las normas registradas en el catálogo oficial de la ISO 29110.
   * Utiliza el catálogo pre-empaquetado para garantizar rendimiento instantáneo (<50ms, RNF-04)
   * y que el build de Vercel/CI nunca falle por llamadas de red durante la generación estática.
   */
  static async getAllStandards(): Promise<StandardSummary[]> {
    return standardsSeedData.standards.map((s: any, idx: number) => {
      const category = s.category as StandardCategoryKey;
      const group = DOCUMENT_GROUP_BY_CATEGORY[category];
      const relations = STANDARD_RELATIONS[s.code];
      const relatedProfiles = relations?.relatedProfiles ?? [];

      return {
        id: `std-${idx + 1}`,
        familyCode: standardsSeedData.family.code,
        code: s.code,
        title: s.title,
        shortTitle: s.shortTitle,
        edition: s.edition,
        category,
        chapterNumber: group?.chapterNumber ?? 4,
        targetAudience: s.targetAudience,
        purpose: s.purpose,
        introduction: s.introduction,
        accessType: s.accessType as 'FREE' | 'ISO_PAID' | 'INSTITUTIONAL',
        officialUrl: s.officialUrl,
        sectionCount: s.sections.length,
        itemCount: s.sections.reduce((acc: number, sec: any) => acc + sec.items.length, 0),
        relatedProfiles,
        searchText: buildSearchText(s, group?.chapterTitle ?? '', relatedProfiles),
      };
    });
  }

  /**
   * Obtiene el detalle completo de una norma por su código oficial (ej. "29110-5-1-2"),
   * incluyendo relaciones, perfiles vinculados, referencias APA 7 y navegación por capítulos.
   */
  static async getStandardByCode(code: string) {
    const standards = standardsSeedData.standards;
    const index = standards.findIndex((s: any) => s.code === code);
    if (index === -1) {
      return null;
    }

    const found = standards[index];
    const category = found.category as StandardCategoryKey;
    const group = DOCUMENT_GROUP_BY_CATEGORY[category];
    const relations = STANDARD_RELATIONS[found.code] ?? {
      relatedProfiles: [],
      relatedStandardCodes: [],
      mainContentTopics: [],
      apaReferences: [],
      accessNote: '',
    };

    const relatedStandards: RelatedStandardLink[] = relations.relatedStandardCodes
      .map((relCode) => standards.find((item: any) => item.code === relCode))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item: any) => ({
        code: item.code,
        shortTitle: item.shortTitle,
        title: item.title,
        category: item.category as StandardCategoryKey,
      }));

    const prevRaw = index > 0 ? standards[index - 1] : null;
    const nextRaw = index < standards.length - 1 ? standards[index + 1] : null;

    return {
      id: `std-${found.code}`,
      family: standardsSeedData.family,
      ...found,
      group,
      relatedProfiles: relations.relatedProfiles,
      relatedStandards,
      mainContentTopics: relations.mainContentTopics,
      apaReferences: relations.apaReferences,
      accessNote: relations.accessNote,
      prevStandard: prevRaw ? { code: prevRaw.code, shortTitle: prevRaw.shortTitle } : null,
      nextStandard: nextRaw ? { code: nextRaw.code, shortTitle: nextRaw.shortTitle } : null,
    };
  }
}
