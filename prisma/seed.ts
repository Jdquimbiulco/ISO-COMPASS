import { PrismaClient, Role, StandardCategory, AccessType, ResponseValue } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

import { calculateCompliance } from '../src/core/compliance-calculator';
import { hashPassword } from '../src/core/rbac';

const prisma = new PrismaClient();
const demoMode = process.env.DEMO_SEED === 'true' && process.env.NODE_ENV !== 'production';
const demoPassword = 'Password123!';
const demoOrgId = 'vse-demo-espe-01';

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
  const evaluator = codes ? undefined : await provisionAccounts();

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
            orderIndex: sec.orderIndex ?? 0,
          },
          create: {
            standardId: standard.id,
            code: sec.code,
            name: sec.name,
            orderIndex: sec.orderIndex ?? 0,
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

  if (demoMode && evaluator && !codes) await seedDemo(evaluator.id);
  console.log('Catálogo cargado.');
}

async function provisionAccounts() {
  const accounts = [
    { email: 'admin@espe.edu.ec', name: 'Administración de ISO-COMPASS', role: Role.ADMIN, env: 'SEED_ADMIN_PASSWORD' },
    { email: 'evaluador@espe.edu.ec', name: 'Evaluación de calidad', role: Role.EVALUATOR, env: 'SEED_EVALUATOR_PASSWORD' },
    { email: 'consultor@espe.edu.ec', name: 'Consulta de calidad', role: Role.CONSULTANT, env: 'SEED_CONSULTANT_PASSWORD' },
  ];
  let evaluator: { id: string } | undefined;
  for (const { email, name, role, env } of accounts) {
    const configured = process.env[env];
    const password = configured || (demoMode ? demoPassword : undefined);
    if (!password) continue;
    if (password.length < 10 || Buffer.byteLength(password) > 72 || (configured && configured === demoPassword)) {
      throw new Error(env + ' debe contener una contraseña propia de 10 caracteres o más y hasta 72 bytes.');
    }
    const passwordHash = hashPassword(password);
    const account = await prisma.user.upsert({
      where: { email },
      update: configured ? { passwordHash } : {},
      create: { email, name, role, passwordHash },
      select: { id: true },
    });
    if (role === Role.EVALUATOR) evaluator = account;
  }
  return evaluator;
}

async function seedDemo(evaluatorId: string) {
  const standard = await prisma.standard.findUniqueOrThrow({
    where: { code: '29110-5-1-2' },
    select: {
      id: true,
      sections: {
        where: { code: { notIn: ['GP', 'IS'] } },
        orderBy: [{ orderIndex: 'asc' }, { code: 'asc' }],
        select: { items: { orderBy: { orderIndex: 'asc' }, select: { id: true, code: true, expectedDeliverable: true, targetRole: true } } },
      },
    },
  });
  const items = standard.sections.flatMap(({ items }) => items);
  const checkpoints = [
    { id: 'andestech-basico-linea-base', date: new Date('2026-11-27T15:00:00Z'), cycle: ['C', 'P', 'C', 'NC', 'C', 'NA', 'C', 'C'] },
    { id: 'andestech-basico-seguimiento', date: new Date('2026-12-04T15:00:00Z'), cycle: ['C', 'C', 'C', 'P', 'C', 'C', 'NC', 'C', 'C', 'NA'] },
  ] as const;

  await prisma.$transaction(async (tx) => {
    await tx.organization.upsert({
      where: { id: demoOrgId },
      update: {},
      create: {
        id: demoOrgId, name: 'AndesTech Solutions (VSE Piloto)', teamSize: 6, targetProfile: 'Perfil Básico',
        description: 'Organización ficticia para demostrar el flujo completo de una autoevaluación.',
      },
    });
    for (const checkpoint of checkpoints) {
      if (await tx.evaluation.findUnique({ where: { id: checkpoint.id }, select: { id: true } })) continue;
      const values = items.map((item, index) => {
        const value: ResponseValue = checkpoint.cycle[index % checkpoint.cycle.length];
        return { item, value, hasEvidence: value === 'C' };
      });
      const result = calculateCompliance(values, items.length);
      await tx.evaluation.create({
        data: {
          id: checkpoint.id,
          organizationId: demoOrgId,
          evaluatorId,
          standardId: standard.id,
          evaluationDate: checkpoint.date,
          compliancePercentage: result.percentage,
          status: result.status,
          notes: 'Datos de demostración. La organización, las respuestas y los adjuntos de la evaluación son ficticios.',
          responses: {
            create: values.map(({ item, value, hasEvidence }) => ({
              item: { connect: { id: item.id } },
              value,
              evaluationDate: checkpoint.date,
              assignedRole: item.targetRole,
              observations: 'Respuesta de demostración para ' + item.code + '.',
              ...(hasEvidence && {
                evidences: {
                  create: {
                    type: 'FILE',
                    title: 'Demostracion-' + item.code + '.txt',
                    urlOrPath: 'base64:' + Buffer.from('Evidencia ficticia de demostración para ' + item.code + '\nProducto esperado: ' + item.expectedDeliverable).toString('base64'),
                  },
                },
              }),
            })),
          },
        },
      });
    }
  });
}

main()
  .catch((e) => {
    console.error('Error durante la ejecución del seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
