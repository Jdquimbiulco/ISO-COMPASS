'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogIn, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { SessionUser } from '@/services/auth.service';

export function Header({ user }: { user: SessionUser | null }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      if (!response.ok) throw new Error();
      router.replace('/login');
      router.refresh();
    } catch {
      setError('No se pudo cerrar la sesión. Inténtalo otra vez.');
    } finally {
      setPending(false);
    }
  }

  return (
    <header className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-950 sm:px-6">
      <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">ISO-COMPASS 2.0</span>
      {user ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm">{user.name} · {user.role}</span>
          <Button type="button" variant="outline" size="sm" onClick={logout} disabled={pending}>
            <LogOut className="mr-1 h-4 w-4" aria-hidden="true" /> Cerrar sesión
          </Button>
          {error && <p role="alert" className="text-sm">{error}</p>}
        </div>
      ) : (
        <Link href="/login" className="inline-flex items-center gap-2 rounded px-3 py-2 text-sm font-semibold text-brand-800 focus-visible:outline dark:text-brand-200">
          <LogIn className="h-4 w-4" aria-hidden="true" /> Iniciar sesión
        </Link>
      )}
    </header>
  );
}
