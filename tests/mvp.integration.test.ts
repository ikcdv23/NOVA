import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import Stripe from 'stripe';

// Solo utiliza la base de QA. Las notificaciones pasan por el POST real y la firma del SDK.
test(
  'checkout: reserva concurrente, timeout, pago firmado, duplicados y cancelación',
  { skip: !process.env.NOVA_TEST_DATABASE_URL },
  async (t) => {
    process.env.DATABASE_URL = process.env.NOVA_TEST_DATABASE_URL;
    process.env.STRIPE_SECRET_KEY = 'sk_test_local';
    delete process.env.STRIPE_WEBHOOK_SECRET;
    process.env.STRIPE_MODE = 'test';
    process.env.BETTER_AUTH_URL = 'http://localhost:3001';
    const { prisma } = await import('../src/lib/prisma');
    const { startOrder, getOrder } = await import('../src/modules/orders/service/order-service');
    const { cancelOrder, checkOrderPayment, openSession } =
      await import('../src/modules/orders/service/stripe-checkout');
    const { paymentConfig } = await import('../src/modules/orders/stripe-client');
    const { linkSession } = await import('../src/modules/orders/repository/order-repository');
    const { POST } = await import('../src/app/api/checkout/webhook/route');
    const { stripe } = paymentConfig();
    assert.equal(
      (await POST(new Request('http://localhost/api/checkout/webhook', { method: 'POST' }))).status,
      503,
    );
    const { addDeliveryAddress, listCustomerAddresses, removeDeliveryAddress } =
      await import('../src/modules/customer/service/address-service');
    const customerId = randomUUID(),
      productId = randomUUID();
    const items = [{ productId, size: 'M', quantity: 2 }];
    const stock = async () =>
      (
        await prisma.variant.findUniqueOrThrow({
          where: { productId_size: { productId, size: 'M' } },
        })
      ).stock;
    type Order = Awaited<ReturnType<typeof startOrder>>;
    function event(
      order: Order,
      status: string,
      paymentStatus: string,
      type = 'checkout.session.completed',
    ) {
      return {
        id: 'evt_' + randomUUID(),
        object: 'event',
        type,
        livemode: false,
        data: {
          object: {
            id: 'cs_test_' + order.id,
            object: 'checkout.session',
            status,
            payment_status: paymentStatus,
            mode: 'payment',
            metadata: { application: 'nova', orderId: order.id },
            client_reference_id: order.id,
            currency: 'eur',
            amount_total: order.totalCents,
          },
        },
      };
    }
    async function notify(message: ReturnType<typeof event>, secret = 'whsec_local_qa') {
      const payload = JSON.stringify(message);
      const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
      return POST(
        new Request('http://localhost/api/checkout/webhook', {
          method: 'POST',
          headers: { 'stripe-signature': signature },
          body: payload,
        }),
      );
    }
    try {
      await prisma.customer.create({
        data: {
          id: customerId,
          name: 'QA',
          email: customerId + '@example.test',
          emailVerified: true,
        },
      });
      const address = await addDeliveryAddress(customerId, {
        name: 'QA',
        city: 'Madrid',
        postalCode: '28001',
        address: 'Dirección QA',
      });
      assert.equal(address.country, 'ES');
      assert.equal(await removeDeliveryAddress(randomUUID(), address.id), false);
      assert.equal((await listCustomerAddresses(customerId))[0].id, address.id);
      await prisma.product.create({
        data: {
          id: productId,
          slug: productId,
          name: 'Prenda QA',
          priceCents: 500,
          published: true,
          collection: 'nueva',
          category: 'Camisas',
          saleCondition: 'NEW',
          measurements: '',
          description: '',
          condition: '',
          variants: { create: { size: 'M', stock: 2 } },
        },
      });
      const reserve = (id: string = randomUUID()) => startOrder(customerId, address.id, items, id);
      await assert.rejects(startOrder(randomUUID(), address.id, items, randomUUID()));
      const results = await Promise.allSettled([reserve(), reserve()]);
      const successes = results.filter((r) => r.status === 'fulfilled');
      assert.equal(successes.length, 1);
      const order = successes[0].value;
      assert.equal(order.totalCents, 1399);
      assert.equal((await reserve(order.id)).id, order.id);
      assert.equal(await getOrder(order.id, randomUUID()), null);
      assert.equal(await stock(), 2);

      // Stripe ya creó la sesión cuando se pierde la primera respuesta HTTP.
      const session = {
        ...event(order, 'open', 'unpaid').data.object,
        url: 'https://checkout.stripe.com/test',
      };
      let firstRequest: string | undefined;
      t.mock.method(
        stripe.checkout.sessions,
        'create',
        async (params: Stripe.Checkout.SessionCreateParams, options: Stripe.RequestOptions) => {
          assert.equal(options.idempotencyKey, order.id);
          assert.equal(params.line_items?.[0].quantity, 2);
          if (!firstRequest) {
            firstRequest = JSON.stringify(params);
            throw new Error('timeout');
          }
          assert.equal(JSON.stringify(params), firstRequest);
          return session;
        },
      );
      await assert.rejects(openSession(order, stripe, 'http://localhost'), /timeout/);
      assert.deepEqual(await openSession(await reserve(order.id), stripe, 'http://localhost'), {
        url: session.url,
      });
      assert.equal((await getOrder(order.id))?.stripeSessionId, session.id);

      const success = event(order, 'complete', 'paid');
      process.env.STRIPE_WEBHOOK_SECRET = 'whsec_local_qa';
      assert.equal((await notify(success, 'whsec_wrong')).status, 400);
      // Un rechazo reintentable no convierte una sesión abierta en venta ni libera la reserva.
      assert.equal(
        (await notify(event(order, 'open', 'unpaid', 'payment_intent.payment_failed'))).status,
        200,
      );
      assert.equal((await getOrder(order.id))?.paymentStatus, 'PENDING');
      assert.equal(await stock(), 2);

      const expiry = event(order, 'expired', 'unpaid', 'checkout.session.expired');
      assert.equal((await notify(expiry)).status, 200);
      assert.equal((await getOrder(order.id))?.status, 'EXPIRED');
      const failed = await reserve();
      await linkSession(failed.id, 'cs_test_' + failed.id);
      await notify(event(failed, 'complete', 'unpaid', 'checkout.session.async_payment_failed'));
      assert.equal((await getOrder(failed.id))?.paymentStatus, 'FAILED');
      const canceled = await reserve();
      await cancelOrder(canceled.id, customerId);
      assert.equal((await getOrder(canceled.id))?.status, 'CANCELED');
      const paid = await reserve();
      await linkSession(paid.id, 'cs_test_' + paid.id);
      const paidEvent = event(paid, 'complete', 'paid');
      assert.deepEqual(
        (await Promise.all([notify(paidEvent), notify(paidEvent)])).map((r) => r.status),
        [200, 200],
      );
      await notify(event(paid, 'expired', 'unpaid', 'checkout.session.expired'));
      assert.equal((await getOrder(paid.id))?.paymentStatus, 'PAID');
      assert.equal(await stock(), 0);
      // Si una confirmación llega después de liberar la reserva, no vende stock de otro comprador.
      const latePayment = event(order, 'complete', 'paid');
      assert.equal((await notify(latePayment)).status, 200);
      assert.equal((await notify(latePayment)).status, 200);
      assert.equal((await getOrder(order.id))?.status, 'PAYMENT_REVIEW');
      assert.equal(await stock(), 0);
      assert.equal(
        await prisma.reservation.count({ where: { orderId: paid.id, status: 'COMMITTED' } }),
        1,
      );
      await prisma.product.update({
        where: { id: productId },
        data: { name: 'Nuevo nombre', priceCents: 1000 },
      });
      assert.equal((await getOrder(paid.id))?.items[0].unitPriceCents, 500);
      assert.equal((await getOrder(paid.id))?.items[0].productName, 'Prenda QA');
      await prisma.variant.update({
        where: { productId_size: { productId, size: 'M' } },
        data: { stock: 5 },
      });
      const review = await startOrder(
        customerId,
        address.id,
        [{ productId, size: 'M', quantity: 4 }],
        randomUUID(),
      );
      assert.equal(review.shippingCents, 0);
      await linkSession(review.id, 'cs_test_' + review.id);
      const wrongTotal = event(review, 'complete', 'paid');
      wrongTotal.data.object.amount_total -= 1;
      await notify(wrongTotal);
      assert.equal((await getOrder(review.id))?.status, 'PAYMENT_REVIEW');
      assert.equal(await stock(), 5);

      // Cuando el comprador vuelve antes del webhook, se consulta la sesión guardada.
      const returned = await startOrder(
        customerId,
        address.id,
        [{ productId, size: 'M', quantity: 1 }],
        randomUUID(),
      );
      const receipt = event(returned, 'complete', 'paid');
      await linkSession(returned.id, receipt.data.object.id);
      const retrieve = t.mock.method(
        Object.getPrototypeOf(stripe.checkout.sessions),
        'retrieve',
        async (sessionId: string) => {
          assert.equal(sessionId, receipt.data.object.id);
          return receipt.data.object;
        },
      );
      await checkOrderPayment(customerId, returned.id);
      assert.equal(retrieve.mock.callCount(), 1);
      assert.equal((await getOrder(returned.id))?.paymentStatus, 'PAID');
      assert.equal(await notify(receipt).then((response) => response.status), 200);
      assert.equal(await stock(), 4);
    } finally {
      await prisma.order.deleteMany({ where: { customerId } });
      await prisma.customer.deleteMany({ where: { id: customerId } });
      await prisma.product.deleteMany({ where: { id: productId } });
      await prisma.$disconnect();
    }
  },
);
