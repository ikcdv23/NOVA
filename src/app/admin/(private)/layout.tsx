import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { requireAdmin } from '@/modules/auth/session';
import { logout } from '@/modules/auth/actions/auth-actions';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración', robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="admin-wrap">
      <div className="admin-bar">
        <div className="admin-sections">
          <Link href="/admin">Inventario</Link>
          <Link href="/admin/envios">Envíos</Link>
          <Link href="/admin/pedidos">Pedidos</Link>
          <Link href="/admin/configuracion">Configuración</Link>
        </div>
        <div>
          <span>{admin.email}</span>
          <form action={logout}>
            <Button variant="text">Cerrar sesión</Button>
          </form>
        </div>
      </div>
      {children}
    </div>
  );
}
