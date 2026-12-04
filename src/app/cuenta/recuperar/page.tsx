import { CustomerForm } from '@/components/auth/customer-form';
export const metadata = { title: 'Recuperar contraseña', robots: { index: false, follow: false } };
export default function Forgot() {
  return (
    <main className="page-wrap login-page">
      <div>
        <h1>Recuperar contraseña</h1>
        <CustomerForm mode="forgot" />
      </div>
    </main>
  );
}
