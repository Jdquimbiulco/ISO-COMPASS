'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LayoutDashboard, LogOut } from 'lucide-react';
import type { SessionUser } from '@/services/auth.service';

const ROLE_LABELS: Record<SessionUser['role'], string> = {
  ADMIN: 'Administrador',
  EVALUATOR: 'Evaluador',
  CONSULTANT: 'Consultor (solo lectura)',
};

export function UserMenu({ user }: { user: SessionUser }) {
  const [leaving, setLeaving] = useState(false);
  const initials = user.name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  const logout = async () => {
    setLeaving(true);
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      // Vuelve a Inicio y recarga para que encabezado y páginas olviden la sesión.
      window.location.assign('/');
    } finally {
      setLeaving(false);
    }
  };

  return (
    <div className="group relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-label={`Perfil de ${user.name}`}
        className="grid h-10 w-10 place-items-center rounded-full bg-[#a7183d] text-sm font-bold text-white ring-offset-2 transition hover:ring-2 hover:ring-[#a7183d]/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a7183d]"
      >
        {initials}
      </button>

      {/* pt-2 mantiene el área de hover continua entre el botón y la tarjeta */}
      <div className="invisible absolute right-0 top-full z-20 w-72 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <div className="rounded-xl border border-[#ebd9df] bg-white p-4 text-left shadow-lg">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#a7183d] font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#25151b]">{user.name}</p>
              <p className="truncate text-xs text-[#6e515e]">{user.email}</p>
            </div>
          </div>
          <p className="mt-3 inline-flex rounded-full bg-[#fbeef1] px-2.5 py-1 text-xs font-semibold text-[#a7183d]">
            Rol: {ROLE_LABELS[user.role] ?? user.role}
          </p>
          <div className="mt-4 grid gap-1 border-t border-[#ebd9df] pt-3 text-sm font-semibold">
            <Link
              href={user.role === 'ADMIN' ? '/admin' : '/evaluaciones'}
              className="flex items-center gap-2 rounded-md px-2 py-2 text-[#25151b] hover:bg-[#fbeef1] hover:text-[#a7183d]"
            >
              <LayoutDashboard size={16} aria-hidden="true" /> Ir al panel
            </Link>
            <button
              type="button"
              onClick={logout}
              disabled={leaving}
              className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-[#25151b] hover:bg-[#fbeef1] hover:text-[#a7183d] disabled:opacity-60"
            >
              <LogOut size={16} aria-hidden="true" /> {leaving ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
