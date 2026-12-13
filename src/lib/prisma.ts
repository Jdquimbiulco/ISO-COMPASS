import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

export function getPrismaClient(): PrismaClient | null {
  if (typeof window !== 'undefined') return null;
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) return null;

  // Limpieza defensiva de comillas por si Vercel las importó con comillas
  let cleanUrl = rawUrl.trim().replace(/^["']|["']$/g, '');

  // Limita y ajusta el pool para evitar saturar Supavisor (Supabase) en dev/serverless
  if (cleanUrl.startsWith('postgres')) {
    const addParam = (key: string, value: string) => {
      if (!cleanUrl.includes(`${key}=`)) {
        cleanUrl += `${cleanUrl.includes('?') ? '&' : '?'}${key}=${value}`;
      }
    };
    addParam('connection_limit', '5');
    addParam('connect_timeout', '15');
    addParam('pool_timeout', '20');
  }

  if (!globalForPrisma.prisma || globalForPrisma.prismaUrl !== cleanUrl) {
    if (globalForPrisma.prisma) {
      void globalForPrisma.prisma.$disconnect().catch(() => {});
    }
    globalForPrisma.prisma = new PrismaClient({
      datasources: {
        db: {
          url: cleanUrl,
        },
      },
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
    globalForPrisma.prismaUrl = cleanUrl;
  }
  return globalForPrisma.prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    if (!client) {
      throw new Error('DATABASE_URL no está configurada o no es accesible.');
    }
    const val = (client as any)[prop];
    if (typeof val === 'function') {
      return val.bind(client);
    }
    return val;
  },
});
