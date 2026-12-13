'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function AdminForm({ entity, id, parent, children, removable = true, onSuccess }: {
  entity: string;
  id?: string;
  parent?: { key: string; value: string };
  children: ReactNode;
  removable?: boolean;
  onSuccess?: (action: 'save' | 'delete') => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState('');

  async function send(action: 'save' | 'delete', form?: HTMLFormElement) {
    setPending(true);
    setMessage('');
    const fields = form ? Object.fromEntries(new FormData(form)) : {};
    if (fields.password === '') delete fields.password;
    try {
      const response = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, ...(parent && { [parent.key]: parent.value }), entity, action, id }),
      });
      const data = await response.json();
      setMessage(response.ok ? 'Cambio guardado.' : data.error || 'No se pudo guardar el cambio.');
      if (response.ok) {
        if (!id) form?.reset();
        setConfirmDelete(false);
        router.refresh();
        onSuccess?.(action);
      }
    } catch {
      setMessage('No se pudo conectar con el servidor.');
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send('save', event.currentTarget);
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border p-3">
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending}>Guardar</Button>
        {id && removable && !confirmDelete && (
          <Button type="button" disabled={pending} variant="outline" onClick={() => setConfirmDelete(true)}>Eliminar</Button>
        )}
        {confirmDelete && (
          <>
            <span className="text-sm">¿Eliminar este registro?</span>
            <Button type="button" disabled={pending} variant="destructive" onClick={() => void send('delete')}>Confirmar eliminación</Button>
            <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>Cancelar</Button>
          </>
        )}
      </div>
      <p role="status" className="text-sm">{message}</p>
    </form>
  );
}
