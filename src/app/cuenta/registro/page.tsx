import Link from 'next/link';
import { CustomerForm } from '@/components/auth/customer-form';
export const metadata = { title: 'Crear cuenta', robots: { index: false, follow: false } };
export default function Register() {
  return (
    <main className="page-wrap login-page">
      <div>
        <h1>Crear cuenta</h1>
        <p>Necesitarás confirmar tu correo. Usa una contraseña de al menos 12 caracteres.</p>
        <CustomerForm mode="register" />
        <p>
          <Link href="/cuenta/acceso">Ya tengo cuenta</Link>
        </p>
      </div>
    </main>
  );
}
