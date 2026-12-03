import { CustomerForm } from '@/components/auth/customer-form';
export const metadata = { title: 'Confirmar correo', robots: { index: false, follow: false } };
export default function Confirm() {
  return (
    <main className="page-wrap login-page">
      <div>
        <h1>Confirmar correo</h1>
        <p>Te enviaremos un nuevo enlace si tu cuenta está pendiente de confirmar.</p>
        <CustomerForm mode="verify" />
      </div>
    </main>
  );
}
