import Link from 'next/link';
import { CustomerForm } from '@/components/auth/customer-form';
export const metadata = { title: 'Tu cuenta', robots: { index: false, follow: false } };
export default function CustomerLogin() {
  return (
    <main className="page-wrap login-page">
      <div>
        <h1>Tu cuenta</h1>
        <CustomerForm mode="login" />
        <p>
          <Link href="/cuenta/registro">Crear cuenta</Link> ·{' '}
          <Link href="/cuenta/recuperar">He olvidado mi contraseña</Link>
        </p>
        <p>
          <Link href="/cuenta/confirmar">Reenviar correo de confirmación</Link>
        </p>
      </div>
    </main>
  );
}
