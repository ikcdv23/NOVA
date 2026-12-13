import { z } from 'zod';
import { customerAuthConfigured, getCustomerAuth } from '@/modules/customer/auth';
import { cartSchema } from '@/modules/cart/logic';
import { OrderInputError } from '@/modules/orders/service/order-service';
import { beginCheckout, PaymentUnavailable } from '@/modules/orders/service/stripe-checkout';

const selection = z.object({ addressId: z.uuid(), attemptId: z.uuid(), items: cartSchema.min(1) });

export async function POST(request: Request) {
  if (!customerAuthConfigured())
    return Response.json({ error: 'El acceso a clientes no está disponible.' }, { status: 503 });
  const session = await getCustomerAuth().api.getSession({ headers: request.headers });
  if (!session?.user.emailVerified)
    return Response.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  const input = selection.safeParse(await request.json().catch(() => null));
  if (!input.success)
    return Response.json(
      { error: 'Revisa la dirección, las tallas y las cantidades.' },
      { status: 400 },
    );
  try {
    const { addressId, items, attemptId } = input.data;
    return Response.json(await beginCheckout(session.user.id, addressId, items, attemptId));
  } catch (error) {
    if (error instanceof OrderInputError)
      return Response.json({ error: error.message }, { status: 409 });
    if (error instanceof PaymentUnavailable)
      return Response.json({ error: error.message }, { status: 503 });
    console.error(
      'Error de checkout',
      input.data.attemptId,
      error instanceof Error ? error.name : 'desconocido',
    );
    return Response.json(
      { error: 'No se ha podido abrir el pago. Reintenta o consulta Mis pedidos.' },
      { status: 503 },
    );
  }
}
