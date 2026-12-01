import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

test(
  'MVP: última unidad, reintentos, histórico, correo recuperable y caducidad',
  { skip: !process.env.NOVA_TEST_DATABASE_URL },
  async () => {
    process.env.DATABASE_URL = process.env.NOVA_TEST_DATABASE_URL;
    process.env.DEMO_MODE = 'false';
    process.env.PAYMENT_MODE = 'simulation';
    process.env.BETTER_AUTH_URL = 'http://localhost:3001';
    const { prisma } = await import('../src/lib/prisma');
    const { reserveOrder, simulatePayment, expireReservations } =
      await import('../src/modules/orders/service/checkout-service');
    const { findPublishedProducts } =
      await import('../src/modules/catalog/repository/catalog-repository');
    const { recordFullRefund, restockReturnedOrder } =
      await import('../src/modules/orders/service/refund-service');
    const admin = await import('../src/modules/admin/repository/admin-repository');
    const { deliverOrderNotifications } =
      await import('../src/modules/orders/service/notification-service');
    const productId = randomUUID(),
      usedId = randomUUID(),
      rateId = randomUUID();
    const customers = [randomUUID(), randomUUID()];
    const details = {
      email: 'forged@example.test',
      name: 'Comprador de prueba',
      address: 'Calle de prueba 1',
      city: 'Prueba',
      postalCode: 'QA001',
      country: 'QT',
    };
    const item = [{ productId, size: 'EU 39', quantity: 1 }];
    const product = {
      name: 'Calzado de prueba',
      slug: `test-${productId}`,
      collection: 'vintage' as const,
      category: 'Calzado' as const,
      gender: 'FEMALE' as const,
      saleCondition: 'NEW' as const,
      priceCents: 2500,
      measurements: '25 cm',
      description: 'Calzado para pruebas',
      condition: 'Nueva con etiquetas' as const,
      published: true,
    };
    const originalFetch = globalThis.fetch;
    const oldEnv = process.env.NODE_ENV;
    const previousSettings = await prisma.storeSettings.findUnique({ where: { id: 'store' } });
    try {
      await prisma.storeSettings.upsert({
        where: { id: 'store' },
        create: { id: 'store', secondHandEnabled: false },
        update: { secondHandEnabled: false },
      });
      for (const id of customers)
        await prisma.customer.create({
          data: { id, email: `${id}@example.test`, name: 'Prueba', emailVerified: true },
        });
      await prisma.product.create({
        data: { id: productId, ...product, variants: { create: { size: 'EU 39', stock: 1 } } },
      });
      await prisma.product.create({
        data: {
          id: usedId,
          ...product,
          slug: `used-${usedId}`,
          saleCondition: 'USED',
          variants: { create: { size: 'S', stock: 1 } },
        },
      });
      await prisma.shippingRate.create({
        data: {
          id: rateId,
          zone: 'Zona de pruebas',
          country: 'QT',
          postalPrefixes: [],
          priceCents: 500,
          approved: true,
        },
      });
      const requestKeys = customers.map(() => randomUUID());
      const attempts = await Promise.allSettled(
        customers.map((id, i) => reserveOrder(id, details, item, requestKeys[i], 3000)),
      );
      assert.equal(
        attempts.filter((r) => r.status === 'fulfilled').length,
        1,
        'Solo se reserva una última unidad',
      );
      const winner = attempts.findIndex((r) => r.status === 'fulfilled');
      const order = (
        attempts[winner] as PromiseFulfilledResult<Awaited<ReturnType<typeof reserveOrder>>>
      ).value;
      assert.equal(
        order.email,
        `${customers[winner]}@example.test`,
        'El correo viene de la cuenta',
      );
      assert.equal(
        (await reserveOrder(customers[winner], details, item, requestKeys[winner], 3000)).id,
        order.id,
      );
      assert.equal(
        (await findPublishedProducts()).find((p) => p.id === productId)?.variants[0].stock,
        0,
      );
      await assert.rejects(simulatePayment(customers[1 - winner], order.id, 'paid'), /encontrado/);
      const expires = order.expiresAt?.getTime();
      await simulatePayment(customers[winner], order.id, 'rejected');
      assert.equal(
        (await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).expiresAt?.getTime(),
        expires,
      );
      await assert.rejects(
        prisma.$transaction((tx) =>
          admin.saveProduct(
            tx,
            productId,
            { ...product, price: 2500, featured: false, variants: [{ size: 'EU 39', stock: 1 }] },
            product.slug,
            true,
          ),
        ),
        /RESERVED/,
      );
      await Promise.all([
        simulatePayment(customers[winner], order.id, 'paid'),
        simulatePayment(customers[winner], order.id, 'paid'),
      ]);
      assert.equal(
        (
          await prisma.variant.findUniqueOrThrow({
            where: { productId_size: { productId, size: 'EU 39' } },
          })
        ).stock,
        0,
      );
      assert.equal(await prisma.orderNotification.count({ where: { orderId: order.id } }), 1);
      await prisma.product.update({
        where: { id: productId },
        data: { name: 'Nombre posterior', priceCents: 9900 },
      });
      await prisma.shippingRate.update({ where: { id: rateId }, data: { priceCents: 1200 } });
      const saved = await prisma.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { items: true },
      });
      assert.equal(saved.items[0].productName, 'Calzado de prueba');
      assert.equal(saved.items[0].unitPriceCents, 2500);
      assert.equal(saved.shippingCents, 500);
      process.env.RESEND_API_KEY = 'test';
      process.env.EMAIL_FROM = 'test@example.test';
      globalThis.fetch = async () => new Response('{}', { status: 503 });
      await deliverOrderNotifications(order.id);
      assert.equal(
        (await prisma.orderNotification.findFirstOrThrow({ where: { orderId: order.id } })).status,
        'FAILED',
      );
      assert.equal(
        (await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus,
        'PAID',
      );
      let deliveries = 0;
      globalThis.fetch = async (_input, init) => {
        deliveries++;
        assert.ok(JSON.parse(String(init?.body)).text.includes('Calzado de prueba'));
        return new Response('{}', { status: 200 });
      };
      await deliverOrderNotifications(order.id);
      await deliverOrderNotifications(order.id);
      assert.equal(deliveries, 1, 'No se reenvía un aviso ya entregado');
      const reference = `qa-refund-${order.id}`;
      await Promise.all([
        recordFullRefund(order.id, reference),
        recordFullRefund(order.id, reference),
      ]);
      await Promise.all([restockReturnedOrder(order.id), restockReturnedOrder(order.id)]);
      assert.equal(
        (
          await prisma.variant.findUniqueOrThrow({
            where: { productId_size: { productId, size: 'EU 39' } },
          })
        ).stock,
        1,
        'Reponer se aplica solo una vez',
      );
      assert.equal(
        (await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus,
        'REFUNDED',
      );
      assert.equal(
        (await findPublishedProducts()).some((p) => p.id === usedId),
        false,
      );
      await assert.rejects(
        reserveOrder(
          customers[1 - winner],
          details,
          [{ productId: usedId, size: 'S', quantity: 1 }],
          randomUUID(),
          3700,
        ),
        /disponible/,
      );
      await prisma.storeSettings.update({
        where: { id: 'store' },
        data: { secondHandEnabled: true },
      });
      assert.equal(
        (await findPublishedProducts()).some((p) => p.id === usedId),
        true,
      );
      const second = await reserveOrder(
        customers[1 - winner],
        details,
        [{ productId: usedId, size: 'S', quantity: 1 }],
        randomUUID(),
        3700,
      );
      await prisma.order.update({
        where: { id: second.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      await Promise.allSettled([
        expireReservations(),
        simulatePayment(customers[1 - winner], second.id, 'paid'),
      ]);
      await expireReservations();
      assert.equal(
        (await prisma.order.findUniqueOrThrow({ where: { id: second.id } })).status,
        'EXPIRED',
      );
      assert.equal(
        (
          await prisma.variant.findUniqueOrThrow({
            where: { productId_size: { productId: usedId, size: 'S' } },
          })
        ).stock,
        1,
      );
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      await assert.rejects(
        reserveOrder(customers[0], details, item, randomUUID(), 3000),
        /disponibles/,
      );
      await assert.rejects(simulatePayment(customers[winner], order.id, 'paid'), /disponible/);
    } finally {
      globalThis.fetch = originalFetch;
      if (oldEnv === undefined) delete (process.env as Record<string, string | undefined>).NODE_ENV;
      else (process.env as Record<string, string | undefined>).NODE_ENV = oldEnv;
      await prisma.order.deleteMany({ where: { customerId: { in: customers } } });
      await prisma.customer.deleteMany({ where: { id: { in: customers } } });
      await prisma.product.deleteMany({ where: { id: { in: [productId, usedId] } } });
      await prisma.shippingRate.deleteMany({ where: { id: rateId } });
      if (previousSettings)
        await prisma.storeSettings.update({
          where: { id: 'store' },
          data: { secondHandEnabled: previousSettings.secondHandEnabled },
        });
      else await prisma.storeSettings.deleteMany({ where: { id: 'store' } });
      await prisma.$disconnect();
    }
  },
);
