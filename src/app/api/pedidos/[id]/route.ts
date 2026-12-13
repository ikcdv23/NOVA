import { getCustomerAuth, customerAuthConfigured } from '@/modules/customer/auth';
import { getOrder } from '@/modules/orders/service/order-service';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!customerAuthConfigured()) return new Response(null, { status: 503 });
  const session = await getCustomerAuth().api.getSession({ headers: request.headers });
  if (!session?.user.emailVerified) return new Response(null, { status: 401 });
  const order = await getOrder((await params).id, session.user.id);
  if (!order) return new Response(null, { status: 404 });
  // El proveedor del carrito usa estas cantidades para retirar las prendas cuando el pedido está pagado.
  return Response.json(
    {
      status: order.paymentStatus,
      items: order.items.map(({ productId, size, quantity }) => ({ productId, size, quantity })),
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
