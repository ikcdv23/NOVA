import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { requireAdmin } from '@/modules/auth/session';
import { listOrders } from '@/modules/orders/service/order-service';
import { orderStatusLabels } from '@/modules/orders/status';
import { money } from '@/config/store';
import type { OrderStatus } from '@/generated/prisma-client/enums';
export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  await requireAdmin();
  const query = await searchParams;
  const page = Math.min(10000, Math.max(1, Number.parseInt(query.page ?? '1') || 1));
  const status =
    query.status && Object.hasOwn(orderStatusLabels, query.status)
      ? (query.status as OrderStatus)
      : undefined;
  const orders = await listOrders(page, status);
  return (
    <section>
      <h1>Pedidos</h1>
      <p>Consulta las prendas, el pago y los datos de entrega.</p>
      <form className="filter-row" action="/admin/pedidos">
        <label>
          Estado
          <select name="status" defaultValue={status ?? ''}>
            <option value="">Todos</option>
            {Object.entries(orderStatusLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Button variant="secondary">Filtrar</Button>
      </form>
      {orders.length ? (
        <ul className="order-list">
          {orders.slice(0, 50).map((o) => (
            <li key={o.id}>
              <Link href={`/admin/pedidos/${o.id}`}>
                <strong>Pedido {o.id.slice(0, 8)}</strong>
                <span>
                  {o.createdAt.toLocaleDateString('es-ES')} · {orderStatusLabels[o.status]}
                </span>
                <strong>{money(o.totalCents)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No hay pedidos con ese estado.</p>
      )}
      <nav aria-label="Páginas de pedidos">
        {page > 1 && (
          <Link href={`/admin/pedidos?page=${page - 1}&status=${status ?? ''}`}>← Anterior </Link>
        )}
        {orders.length > 50 && (
          <Link href={`/admin/pedidos?page=${page + 1}&status=${status ?? ''}`}> Siguiente →</Link>
        )}
      </nav>
    </section>
  );
}
