import * as React from 'react';
import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { hashPassword, verifyPassword, getRolePermissions, type UserRole } from '@/core/rbac';
import { getPrismaClient } from '@/lib/prisma';
import { SESSION_COOKIE_NAME } from '@/lib/access';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const DEVELOPMENT_SECRET = 'iso-compass-super-secret-key-development-2026';
export const DEVELOPMENT_PASSWORD = 'Password123!';

function sign(payload: string): Buffer {
  const secret = process.env.AUTH_SECRET?.trim();
  if (process.env.NODE_ENV === 'production' && (!secret || secret === DEVELOPMENT_SECRET)) {
    throw new Error('Configura un AUTH_SECRET exclusivo para este entorno.');
  }
  return createHmac('sha256', secret || DEVELOPMENT_SECRET).update(payload).digest();
}

export function createSessionToken(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    expires: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  })).toString('base64url');
  return [payload, sign(payload).toString('base64url')].join('.');
}

export function verifySessionToken(token: string): string | null {
  try {
    const [payload, signature, extra] = token.split('.');
    if (!payload || !signature || extra !== undefined) return null;
    const expected = sign(payload);
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

    const { id, expires } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof id !== 'string' || !Number.isSafeInteger(expires) || expires <= Date.now() / 1000) return null;
    return id;
  } catch {
    return null;
  }
}

/**
 * Una sola consulta de la cuenta por solicitud: el layout y la página comparten el resultado
 * (React `cache`), y el rol se lee siempre desde la base de datos.
 */
const perRequest: <T extends (...args: never[]) => unknown>(fn: T) => T =
  (React as { cache?: <T>(fn: T) => T }).cache ?? ((fn) => fn); // fuera de Next (pruebas) no memoriza

const loadSessionUser = perRequest(async (id: string): Promise<SessionUser | null> => {
  const client = getPrismaClient();
  if (!client) return null;
  return client.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true },
  });
});

export class AuthService {
  static async getAuthenticatedSession(): Promise<SessionUser | null> {
    const token = cookies().get(SESSION_COOKIE_NAME)?.value;
    const id = token ? verifySessionToken(token) : null;
    return id ? loadSessionUser(id) : null;
  }

  static async authenticateUser(email: string, password: string): Promise<SessionUser | null> {
    if (process.env.NODE_ENV === 'production' && password === DEVELOPMENT_PASSWORD) return null;
    const client = getPrismaClient();
    if (!client) throw new Error('La base de datos no está configurada.');
    const account = await client.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!account || !verifyPassword(password, account.passwordHash)) return null;
    const { id, name, email: accountEmail, role } = account;
    return { id, name, email: accountEmail, role };
  }

  static getCookieName(): string {
    return SESSION_COOKIE_NAME;
  }

  static getPermissions(role: UserRole) {
    return getRolePermissions(role);
  }

  static hashUserPassword(password: string): string {
    return hashPassword(password);
  }
}
