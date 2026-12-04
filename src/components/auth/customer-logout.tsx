'use client';
import { useRouter } from 'next/navigation';
import { customerAuthClient } from '@/modules/customer/client';
export function CustomerLogout() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await customerAuthClient.signOut();
        router.push('/cuenta/acceso');
        router.refresh();
      }}
    >
      Cerrar sesión
    </button>
  );
}
