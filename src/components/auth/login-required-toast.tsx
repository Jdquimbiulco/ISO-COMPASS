'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Lock, X } from 'lucide-react';
import { LOGIN_REQUIRED_EVENT, safeNextPath, sectionName } from '@/lib/access';

const VISIBLE_MS = 6000;

/** Aviso flotante que pide iniciar sesión al intentar abrir una sección protegida. */
export function LoginRequiredToast() {
  const [destination, setDestination] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const show = useCallback((target: string) => {
    setDestination(target);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDestination(null), VISIBLE_MS);
  }, []);

  useEffect(() => {
    const onRequired = (event: Event) => {
      const target = safeNextPath((event as CustomEvent<{ destination?: string }>).detail?.destination);
      if (target) show(target);
    };
    window.addEventListener(LOGIN_REQUIRED_EVENT, onRequired);

    // Llegada desde una ruta protegida abierta sin sesión (redirección del servidor).
    const url = new URL(window.location.href);
    if (url.searchParams.get('acceso') === 'requerido') {
      show(safeNextPath(url.searchParams.get('destino')) ?? '/evaluaciones');
      url.searchParams.delete('acceso');
      url.searchParams.delete('destino');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }

    return () => {
      window.removeEventListener(LOGIN_REQUIRED_EVENT, onRequired);
      clearTimeout(timer.current);
    };
  }, [show]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 sm:bottom-6 sm:justify-end sm:px-6">
      {destination && (
        <div role="status" className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-brand-200 bg-white p-4 shadow-lg dark:border-brand-900 dark:bg-gray-900">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-200">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-50">Inicia sesión para continuar</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              {sectionName(destination) ? `La sección ${sectionName(destination)}` : 'Esta sección'} requiere una sesión
              iniciada. Sin sesión solo puedes explorar la biblioteca.
            </p>
            <Link
              href={`/login?next=${encodeURIComponent(destination)}`}
              className="inline-flex rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Iniciar sesión
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setDestination(null)}
            aria-label="Cerrar aviso"
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
