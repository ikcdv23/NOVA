'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { customerAuthClient } from '@/modules/customer/client';
import { CustomerLogout } from './customer-logout';

export function CustomerMenu({ onOpen }: { onOpen: () => void }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => {
    if (menu.current) menu.current.open = false;
  };
  const [open, setOpen] = useState(false);

  return (
    <details
      ref={menu}
      className="customer-menu"
      onToggle={({ currentTarget }) => {
        setOpen(currentTarget.open);
        if (currentTarget.open) onOpen();
      }}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (relatedTarget && !currentTarget.contains(relatedTarget)) currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}
    >
      <summary aria-label="Cuenta">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2" />
        </svg>
        <span>Cuenta</span>
      </summary>
      {open && <CustomerMenuContent closeMenu={closeMenu} />}
    </details>
  );
}

function CustomerMenuContent({ closeMenu }: { closeMenu: () => void }) {
  const { data: session, isPending, error } = customerAuthClient.useSession();
  return (
    <div className="customer-menu-panel">
      {isPending ? (
        <span role="status">Cargando cuenta…</span>
      ) : session ? (
        <>
          <Link href="/cuenta" onClick={closeMenu}>
            Mis pedidos
          </Link>
          <CustomerLogout onDone={closeMenu} />
        </>
      ) : (
        <Link href="/cuenta/acceso" onClick={closeMenu}>
          {error ? 'Ir a mi cuenta' : 'Iniciar sesión'}
        </Link>
      )}
    </div>
  );
}
