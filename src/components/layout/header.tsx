import Link from 'next/link';
import { LogIn } from 'lucide-react';
import { UserMenu } from '@/components/layout/user-menu';
import type { SessionUser } from '@/services/auth.service';

const ROLE_LABELS: Record<SessionUser['role'], string> = {
  ADMIN: 'Administrador',
  EVALUATOR: 'Evaluador',
  CONSULTANT: 'Consultor',
};

export function Header({ user }: { user: SessionUser | null }) {
  return (
    <header className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-950 sm:px-6">
      <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">ISO-COMPASS 2.0</span>
      {user ? (
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-tight">{user.name}</p>
            <p className="text-xs text-brand-800 dark:text-brand-200">{ROLE_LABELS[user.role]}</p>
          </div>
          <UserMenu user={user} />
        </div>
      ) : (
        <Link href="/login" className="inline-flex items-center gap-2 rounded border border-brand-200 px-3 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline dark:text-brand-200">
          <LogIn className="h-4 w-4" aria-hidden="true" /> Iniciar sesión
        </Link>
      )}
    </header>
  );
}
