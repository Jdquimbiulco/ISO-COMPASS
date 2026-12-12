'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { LOGIN_REQUIRED_EVENT } from '@/lib/access';

type Props = ComponentProps<typeof Link> & { href: string; authenticated: boolean };

/** Con sesión es un enlace normal; sin sesión no navega y muestra el aviso para iniciar sesión. */
export function ProtectedLink({ authenticated, href, onClick, ...props }: Props) {
  if (authenticated) return <Link href={href} onClick={onClick} {...props} />;
  return (
    <Link
      href={href}
      aria-disabled="true"
      {...props}
      onClick={(event) => {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent(LOGIN_REQUIRED_EVENT, { detail: { destination: href } }));
      }}
    />
  );
}
