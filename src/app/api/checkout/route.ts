import { z } from 'zod';
import { customerAuthConfigured, getCustomerAuth } from '@/modules/customer/auth';
import { cartSchema } from '@/modules/cart/logic';
import { OrderInputError } from '@/modules/orders/service/order-service';
import { beginCheckout } from '@/modules/orders/service/stripe-checkout';
import { PaymentUnavailable } from '@/modules/orders/stripe-client';

const selection = z.object({ addressId: z.uuid(), attemptId: z.uuid(), items: cartSchema.min(1) });

export async function POST(request: Request) {
  // La sesión del navegador identifica al comprador que puede iniciar el pago.
  if (!customerAuthConfigured())
    return Response.json({ error: 'El acceso a clientes no está disponible.' }, { status: 503 });
  const session = await getCustomerAuth().api.getSession({ headers: request.headers });

  if (!session?.user.emailVerified)
    return Response.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });

  // purchase-summary.tsx envía dirección, intento y artículos con talla y cantidad.
  // Validamos el formato aquí. El servicio calcula los precios con datos de la tienda.
  const input = selection.safeParse(await request.json().catch(() => null));

  if (!input.success)
    return Response.json(
      { error: 'Revisa la dirección, las tallas y las cantidades.' },
      { status: 400 },
    );

  try {
    const { addressId, items, attemptId } = input.data;
    // stripe-checkout.ts guarda el pedido, reserva las unidades y devuelve la URL a handlePay.
    return Response.json(await beginCheckout(session.user.id, addressId, items, attemptId));
    // todo salio bien, entonces llama a la fincion beginCheckout que devuelve la url de checkout de stripe o la url del pedido si ya no se puede pagar

  } catch (error) {
    if (error instanceof OrderInputError) // algun error en la entrada del pedido, como tallas no disponibles
      return Response.json({ error: error.message }, { status: 409 });

    if (error instanceof PaymentUnavailable) // error de Stripe, como clave no configurada o fallo de red, no es error del codigo de nova
      return Response.json({ error: error.message }, { status: 503 });
    // La terminal identifica el intento para poder investigar el fallo.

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
