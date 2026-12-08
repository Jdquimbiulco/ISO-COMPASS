import { PrismaClient, Role, StandardCategory, AccessType } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { calculateCompliance } from '../src/core/compliance-calculator';
import type { ResponseValue } from '../src/core/types';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando carga de datos iniciales (Seed ISO-COMPASS)...');

  // 2. Cargar archivo JSON con las normas de la familia ISO/IEC 29110
  const dataPath = path.join(__dirname, 'seed-data', 'iso-29110-standards.json');
  const rawData = fs.readFileSync(dataPath, 'utf-8');
  const seedData = JSON.parse(rawData);
  const selection = process.argv.slice(2).find((arg) => arg.startsWith('--standards='));
  const codes = selection?.slice('--standards='.length).split(',');
  if (codes?.some((code) => !seedData.standards.some((standard: { code: string }) => standard.code === code))) {
    throw new Error('La selección contiene una norma que no está en el catálogo.');
  }
  if (!codes) await createSampleAccounts();

  // Crear o actualizar la Familia
  const family = await prisma.family.upsert({
    where: { code: seedData.family.code },
    update: {
      name: seedData.family.name,
      description: seedData.family.description,
    },
    create: {
      code: seedData.family.code,
      name: seedData.family.name,
      description: seedData.family.description,
    },
  });
  console.log(`Familia registrada: ${family.name}`);

  // Cargar cada Norma, sus Secciones y sus Items
  for (const std of seedData.standards) {
    if (codes && !codes.includes(std.code)) continue;
    await prisma.$transaction(async (tx) => {
      const standard = await tx.standard.upsert({
        where: { code: std.code },
        update: {
          title: std.title,
          shortTitle: std.shortTitle,
          edition: std.edition,
          category: std.category as StandardCategory,
          targetAudience: std.targetAudience,
          purpose: std.purpose,
          introduction: std.introduction,
          officialUrl: std.officialUrl,
          accessType: std.accessType as AccessType,
        },
        create: {
          familyId: family.id,
          code: std.code,
          title: std.title,
          shortTitle: std.shortTitle,
          edition: std.edition,
          category: std.category as StandardCategory,
          targetAudience: std.targetAudience,
          purpose: std.purpose,
          introduction: std.introduction,
          officialUrl: std.officialUrl,
          accessType: std.accessType as AccessType,
        },
      });

      for (const sec of std.sections) {
        const section = await tx.section.upsert({
          where: {
            standardId_code: {
              standardId: standard.id,
              code: sec.code,
            },
          },
          update: {
            name: sec.name,
            orderIndex: sec.orderIndex,
          },
          create: {
            standardId: standard.id,
            code: sec.code,
            name: sec.name,
            orderIndex: sec.orderIndex,
          },
        });

        for (const [orderIndex, item] of sec.items.entries()) {
          await tx.checklistItem.upsert({
            where: {
              sectionId_code: {
                sectionId: section.id,
                code: item.code,
              },
            },
            update: {
              statement: item.statement,
              expectedDeliverable: item.expectedDeliverable,
              targetRole: item.targetRole,
              orderIndex,
            },
            create: {
              sectionId: section.id,
              code: item.code,
              statement: item.statement,
              expectedDeliverable: item.expectedDeliverable,
              targetRole: item.targetRole,
              orderIndex,
            },
          });
        }
      }
    }, { timeout: 30000 });
  }

  if (codes) return;

  // 3. Crear una Organización de ejemplo (VSE) requerida en los entregables
  const sampleOrg = await prisma.organization.upsert({
    where: { id: 'vse-demo-espe-01' },
    update: {},
    create: {
      id: 'vse-demo-espe-01',
      name: 'AndesTech Solutions (VSE Piloto)',
      teamSize: 6,
      targetProfile: 'Perfil Básico',
      description: 'Empresa ecuatoriana de desarrollo de software para el sector logístico con un equipo de 6 ingenieros.',
    },
  });

  console.log(`Organización de ejemplo registrada: ${sampleOrg.name}`);

  // 4. Evaluación demostrativa completa de AndesTech (67 tareas del Perfil Básico)
  await seedDemoEvaluation();
  console.log('¡Carga de datos iniciales completada con éxito!');
}

interface DemoEvaluationFile {
  evaluationId: string;
  organizationId: string;
  standardCode: string;
  evaluatorEmail: string;
  evaluationDate: string;
  notes: string;
  responses: Array<{
    code: string;
    value: ResponseValue;
    assignedRole: string;
    observations: string;
    evidence?: { type: 'LINK'; title: string; url: string };
  }>;
}

/**
 * Carga la evaluación demostrativa de AndesTech. Es idempotente: al repetir el seed
 * se restablecen las calificaciones del archivo y no se duplican las evidencias.
 */
async function seedDemoEvaluation() {
  const dataPath = path.join(__dirname, 'seed-data', 'andestech-evaluation.json');
  const demo: DemoEvaluationFile = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

  const evaluator = await prisma.user.findUnique({ where: { email: demo.evaluatorEmail }, select: { id: true } });
  const standard = await prisma.standard.findUnique({
    where: { code: demo.standardCode },
    select: {
      id: true,
      sections: { select: { code: true, items: { select: { id: true, code: true } } } },
    },
  });
  if (!evaluator || !standard) {
    console.warn('No se cargó la evaluación demostrativa: falta el evaluador o la norma en la base de datos.');
    return;
  }

  // Solo las secciones vigentes (GP.1…IS.6); se ignoran las secciones heredadas "GP" e "IS".
  const items = new Map(
    standard.sections
      .filter((section) => section.code !== 'GP' && section.code !== 'IS')
      .flatMap((section) => section.items.map((item) => [item.code, item.id] as const))
  );
  const missing = demo.responses.filter((response) => !items.has(response.code)).map((response) => response.code);
  if (missing.length) throw new Error(`La evaluación demostrativa contiene ítems inexistentes: ${missing.join(', ')}`);

  const evaluationDate = new Date(demo.evaluationDate);
  await prisma.evaluation.upsert({
    where: { id: demo.evaluationId },
    update: { notes: demo.notes },
    create: {
      id: demo.evaluationId,
      organizationId: demo.organizationId,
      standardId: standard.id,
      evaluatorId: evaluator.id,
      evaluationDate,
      notes: demo.notes,
    },
  });

  await prisma.$transaction(async (tx) => {
    for (const entry of demo.responses) {
      const itemId = items.get(entry.code)!;
      const fields = {
        value: entry.value,
        observations: entry.observations,
        assignedRole: entry.assignedRole,
        evaluationDate,
      };
      const response = await tx.evaluationResponse.upsert({
        where: { evaluationId_itemId: { evaluationId: demo.evaluationId, itemId } },
        update: fields,
        create: { evaluationId: demo.evaluationId, itemId, ...fields },
      });
      if (entry.evidence) {
        const exists = await tx.evidence.findFirst({
          where: { responseId: response.id, urlOrPath: entry.evidence.url },
          select: { id: true },
        });
        if (!exists) {
          await tx.evidence.create({
            data: { responseId: response.id, type: 'LINK', title: entry.evidence.title, urlOrPath: entry.evidence.url },
          });
        }
      }
    }

    const result = calculateCompliance(demo.responses, items.size);
    await tx.evaluation.update({
      where: { id: demo.evaluationId },
      data: { compliancePercentage: result.percentage, status: result.status },
    });
    console.log(`Evaluación demostrativa registrada: ${demo.responses.length} ítems, ${result.percentage}% (${result.statusLabel}).`);
  }, { timeout: 60000 });
}

async function createSampleAccounts() {
  // 1. Crear usuarios por defecto con roles RBAC
  console.log('Creando usuarios iniciales...');
  // Password hash real para "Password123!" generado con bcryptjs
  const samplePasswordHash = '$2a$10$rVlPBUtgbHPNnlJscdZWi.3WIRcjLmjfa5KxqhTnKHbRNTAKRQuGG';

  const admin = await prisma.user.upsert({
    where: { email: 'admin@espe.edu.ec' },
    update: {},
    create: {
      name: 'Juan Quimbiulco (Administrador GP)',
      email: 'admin@espe.edu.ec',
      passwordHash: samplePasswordHash,
      role: Role.ADMIN,
    },
  });

  const evaluator = await prisma.user.upsert({
    where: { email: 'evaluador@espe.edu.ec' },
    update: {},
    create: {
      name: 'Ing. Evaluador Calidad',
      email: 'evaluador@espe.edu.ec',
      passwordHash: samplePasswordHash,
      role: Role.EVALUATOR,
    },
  });

  const consultant = await prisma.user.upsert({
    where: { email: 'consultor@espe.edu.ec' },
    update: {},
    create: {
      name: 'Auditor Consultor',
      email: 'consultor@espe.edu.ec',
      passwordHash: samplePasswordHash,
      role: Role.CONSULTANT,
    },
  });

  console.log(`Usuarios creados: Admin (${admin.email}), Evaluador (${evaluator.email}), Consultor (${consultant.email})`);
}

main()
  .catch((e) => {
    console.error('Error durante la ejecución del seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
