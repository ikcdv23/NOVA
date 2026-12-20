'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { customerAuthClient } from '@/modules/customer/client';

export function CustomerLogout({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function logout() {
    setPending(true);
    setError(false);
    try {
      const result = await customerAuthClient.signOut();
      if (result.error) {
        setError(true);
        return;
      }
      onDone();
      router.replace('/cuenta/acceso');
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button variant="text" type="button" disabled={pending} onClick={logout}>
        {pending ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </Button>
      {error && <span role="alert">No se pudo cerrar la sesión.</span>}
    </>
  );
}
