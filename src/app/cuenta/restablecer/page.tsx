import { CustomerForm } from '@/components/auth/customer-form';
export const metadata = { title: 'Cambiar contraseña', robots: { index: false, follow: false } };
export default function Reset() {
  return (
    <main className="page-wrap login-page">
      <div>
        <h1>Cambiar contraseña</h1>
        <CustomerForm mode="reset" />
      </div>
    </main>
  );
}
