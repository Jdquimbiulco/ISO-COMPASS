import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { AuthService, DEVELOPMENT_PASSWORD } from './auth.service';

const id = z.string().min(1).max(80);
const code = z.string().trim().min(1).max(70).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/);
const name = z.string().trim().min(1).max(200);
const text = z.string().trim().min(1).max(4000);
const orderIndex = z.coerce.number().int().min(0).max(9999);
const role = z.enum(['ADMIN', 'EVALUATOR', 'CONSULTANT']);
const webUrl = z.string().trim().max(2048).url().regex(/^https?:\/\//i);
const password = z.string().min(10).refine((value) => Buffer.byteLength(value) <= 72 && value !== DEVELOPMENT_PASSWORD);

export const adminMutation = z.union([
  z.object({ entity: z.literal('family'), action: z.literal('save'), id: id.optional(), code, name, description: text }),
  z.object({
    entity: z.literal('standard'), action: z.literal('save'), id: id.optional(), familyId: id,
    code, title: name, shortTitle: name, edition: name, targetAudience: name, purpose: text, introduction: text,
    officialUrl: webUrl, accessType: z.enum(['FREE', 'ISO_PAID', 'INSTITUTIONAL']),
    category: z.enum(['OVERVIEW', 'FRAMEWORK', 'ASSESSMENT', 'SPECIFICATIONS', 'GUIDELINES']),
  }),
  z.object({ entity: z.literal('section'), action: z.literal('save'), id: id.optional(), standardId: id, code, name, orderIndex }),
  z.object({ entity: z.literal('item'), action: z.literal('save'), id: id.optional(), sectionId: id, code, statement: text, expectedDeliverable: text, targetRole: name, orderIndex }),
  z.object({ entity: z.literal('user'), action: z.literal('save'), id: id.optional(), name, email: z.string().trim().email().max(254), password: password.optional(), role }),
  z.object({ entity: z.enum(['user', 'family', 'standard', 'section', 'item']), action: z.literal('delete'), id }),
]);

export class AdminError extends Error {}

const publicUserFields = {
  id: true, name: true, email: true, role: true, _count: { select: { evaluations: true } },
} satisfies Prisma.UserSelect;

async function checkChecklist(tx: Prisma.TransactionClient, standardId: string) {
  const standard = await tx.standard.findUniqueOrThrow({
    where: { id: standardId },
    select: { _count: { select: { evaluations: true } } },
  });
  if (standard._count.evaluations) {
    throw new AdminError('El checklist tiene evaluaciones. Crea otra norma o edición con un código distinto para cambiar sus ítems.');
  }
}

export class AdminService {
  static async getDashboardData(standardId?: string) {
    const [users, families, selectedStandard] = await Promise.all([
      prisma.user.findMany({ orderBy: { name: 'asc' }, select: publicUserFields }),
      prisma.family.findMany({
        orderBy: { code: 'asc' },
        select: {
          id: true, code: true, name: true, description: true,
          standards: { orderBy: { code: 'asc' }, select: { id: true, code: true, shortTitle: true } },
        },
      }),
      standardId ? prisma.standard.findUnique({
        where: { id: standardId },
        include: {
          _count: { select: { evaluations: true } },
          sections: { orderBy: [{ orderIndex: 'asc' }, { code: 'asc' }], include: { items: { orderBy: [{ orderIndex: 'asc' }, { code: 'asc' }] } } },
        },
      }) : null,
    ]);
    return { users, families, selectedStandard };
  }

  static async mutate(input: z.infer<typeof adminMutation>, actorId: string) {
    const passwordHash = input.entity === 'user' && input.action === 'save' && input.password
      ? AuthService.hashUserPassword(input.password)
      : undefined;

    await prisma.$transaction(async (tx) => {
      if (input.action === 'delete') {
        switch (input.entity) {
          case 'user':
            if (input.id === actorId) throw new AdminError('Conserva tu propia cuenta administradora.');
            await tx.user.delete({ where: { id: input.id } });
            return;
          case 'family':
            if (await tx.standard.count({ where: { familyId: input.id } })) throw new AdminError('Retira primero las normas de esta familia.');
            await tx.family.delete({ where: { id: input.id } });
            return;
          case 'standard':
            await checkChecklist(tx, input.id);
            await tx.standard.delete({ where: { id: input.id } });
            return;
          case 'section': {
            const section = await tx.section.findUniqueOrThrow({ where: { id: input.id }, select: { standardId: true } });
            await checkChecklist(tx, section.standardId);
            await tx.section.delete({ where: { id: input.id } });
            return;
          }
          case 'item': {
            const item = await tx.checklistItem.findUniqueOrThrow({ where: { id: input.id }, select: { section: { select: { standardId: true } } } });
            await checkChecklist(tx, item.section.standardId);
            await tx.checklistItem.delete({ where: { id: input.id } });
            return;
          }
        }
      }

      switch (input.entity) {
        case 'user': {
          const data = { name: input.name, email: input.email.toLowerCase(), role: input.role };
          if (input.id) {
            if (input.id === actorId && input.role !== 'ADMIN') throw new AdminError('Conserva tu propio rol administrador.');
            await tx.user.update({ where: { id: input.id }, data: { ...data, passwordHash } });
          } else {
            if (!passwordHash) throw new AdminError('Asigna una contraseña propia a la cuenta.');
            await tx.user.create({ data: { ...data, passwordHash } });
          }
          break;
        }
        case 'family': {
          const { code, name, description } = input;
          if (input.id) await tx.family.update({ where: { id: input.id }, data: { code, name, description } });
          else await tx.family.create({ data: { code, name, description } });
          break;
        }
        case 'standard': {
          const { entity, action, id, ...data } = input;
          if (id) {
            const previous = await tx.standard.findUniqueOrThrow({ where: { id }, select: { code: true, edition: true } });
            if (previous.code !== data.code || previous.edition !== data.edition) await checkChecklist(tx, id);
            await tx.standard.update({ where: { id }, data });
          } else await tx.standard.create({ data });
          break;
        }
        case 'section': {
          const { id, standardId, code, name, orderIndex } = input;
          await checkChecklist(tx, standardId);
          if (id) await tx.section.update({ where: { id, standardId }, data: { code, name, orderIndex } });
          else await tx.section.create({ data: { standardId, code, name, orderIndex } });
          break;
        }
        case 'item': {
          const { id, sectionId, code, statement, expectedDeliverable, targetRole, orderIndex } = input;
          const parent = await tx.section.findUniqueOrThrow({ where: { id: sectionId }, select: { standardId: true } });
          await checkChecklist(tx, parent.standardId);
          const data = { code, statement, expectedDeliverable, targetRole, orderIndex };
          if (id) await tx.checklistItem.update({ where: { id, sectionId }, data });
          else await tx.checklistItem.create({ data: { sectionId, ...data } });
          break;
        }
      }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
