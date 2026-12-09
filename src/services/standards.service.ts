import { getPrismaClient } from '@/lib/prisma';
import { standardsSeedData } from '@/data/standards-data';

export const standardGroups = {
  OVERVIEW: 'Visión general y vocabulario',
  FRAMEWORK: 'Marco y especificaciones de perfiles',
  SPECIFICATIONS: 'Marco y especificaciones de perfiles',
  ASSESSMENT: 'Evaluación y certificación',
  GUIDELINES: 'Guías de aplicación',
} as const;

export const accessLabels: Record<string, string> = {
  FREE: 'Acceso gratuito',
  ISO_PAID: 'Catálogo ISO',
  INSTITUTIONAL: 'Acceso institucional',
};

const official = new Map(standardsSeedData.standards.map((standard) => [standard.code, standard]));

export class StandardsService {
  static async getAllStandards() {
    const database = getPrismaClient();
    if (!database) {
      return standardsSeedData.standards.map((standard) => ({
        ...standard,
        familyCode: standardsSeedData.family.code,
        familyName: standardsSeedData.family.name,
        itemCount: standard.sections.reduce((total, section) => total + section.items.length, 0),
      }));
    }
    const standards = await database.standard.findMany({
      orderBy: [{ family: { name: 'asc' } }, { code: 'asc' }],
      include: {
        family: { select: { code: true, name: true } },
        sections: { select: { code: true, _count: { select: { items: true } } } },
      },
    });
    return standards.map((standard) => ({
      ...standard,
      familyCode: standard.family.code,
      familyName: standard.family.name,
      itemCount: standard.sections
        .filter(({ code }) => standard.code !== '29110-5-1-2' || !standard.sections.some((entry) => entry.code === 'GP.1') || !['GP', 'IS'].includes(code))
        .reduce((total, section) => total + section._count.items, 0),
    }));
  }

  static async getStandardByCode(code: string) {
    const database = getPrismaClient();
    const reference = official.get(code);

    if (!database) {
      return reference ? {
        ...reference,
        family: standardsSeedData.family,
        sections: reference.sections,
        sources: reference.sources,
      } : null;
    }

    const standard = await database.standard.findUnique({
      where: { code },
      include: {
        family: true,
        sections: {
          orderBy: [{ orderIndex: 'asc' }, { code: 'asc' }],
          include: { items: { orderBy: [{ orderIndex: 'asc' }, { code: 'asc' }] } },
        },
      },
    });
    if (!standard) return null;
    const sections = code === '29110-5-1-2' && standard.sections.some((entry) => entry.code === 'GP.1')
      ? standard.sections.filter((entry) => !['GP', 'IS'].includes(entry.code))
      : standard.sections;
    return {
      ...standard,
      sections,
      profiles: reference?.profiles,
      mainContent: reference?.mainContent,
      related: reference?.related ?? [],
      sources: [
        { label: 'Fuente de esta edición', url: standard.officialUrl },
        ...(reference?.sources.slice(1) ?? []),
      ],
    };
  }
}
