import Link from 'next/link';
import { requireAdmin } from '@/modules/auth/session';
import { logout } from '@/modules/auth/actions/auth-actions';
import { store } from '@/config/store';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración', robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="admin-wrap" data-ui>
      <div className="admin-bar">
        <div><Link href="/admin">{store.name} / Inventario</Link>{' · '}<Link href="/admin/envios">Envíos</Link></div>
        <div>
          <span>{admin.email}</span>
          <form action={logout}>
            <button className="text-button">Cerrar sesión</button>
          </form>
        </div>
      </div>
      {children}
    </div>
  );
}
