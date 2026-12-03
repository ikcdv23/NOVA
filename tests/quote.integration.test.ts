import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

test(
  'el servidor calcula la selección con una tarifa aprobada y bloquea destinos desconocidos',
  { skip: !process.env.NOVA_TEST_DATABASE_URL },
  async () => {
    process.env.DATABASE_URL = process.env.NOVA_TEST_DATABASE_URL;
    process.env.DEMO_MODE = 'false';
    const { prisma } = await import('../src/lib/prisma');
    const { previewOrder } = await import('../src/modules/orders/actions/quote-actions');
    const id = randomUUID();
    const rateId = randomUUID();
    const data = {
      email: 'test@example.test',
      name: 'Prueba',
      address: 'Calle 1',
      city: 'Ciudad',
      postalCode: 'ABC123',
      country: 'ZZ',
    };
    try {
      await prisma.product.create({
        data: {
          id,
          name: 'Prenda de prueba',
          slug: `test-${id}`,
          collection: 'nueva',
          saleCondition: 'NEW',
          category: 'test',
          priceCents: 2000,
          measurements: '',
          description: '',
          condition: '',
          published: true,
          variants: { create: { size: 'M', stock: 3 } },
        },
      });
      await prisma.shippingRate.create({
        data: {
          id: rateId,
          zone: 'Prueba',
          country: 'ZZ',
          postalPrefixes: ['ABC'],
          priceCents: 500,
          approved: true,
        },
      });
      const items = [{ productId: id, size: 'M', quantity: 2, priceCents: 1 }];
      const result = await previewOrder(data, items);
      assert.deepEqual(result.quote, {
        subtotalCents: 4000,
        shippingCents: 500,
        zone: 'Prueba',
        totalCents: 4500,
      });
      const unavailable = await previewOrder({ ...data, postalCode: 'OTRO' }, items);
      assert.match(unavailable.error ?? '', /tarifa/);
      const invalid = await previewOrder({ ...data, country: 'XY' }, items);
      assert.ok(invalid.fieldErrors?.country);
    } finally {
      await prisma.shippingRate.deleteMany({ where: { id: rateId } });
      await prisma.product.deleteMany({ where: { id } });
      await prisma.$disconnect();
    }
  },
);
