// Exclusivamente para la base aislada que arranca qa-database.ts.
import { randomUUID } from 'node:crypto';
import { prisma } from '../src/lib/prisma';
import { hashPassword } from '../src/modules/auth/password';
import { demoProducts } from '../src/modules/catalog/demo';
const url = new URL(process.env.DATABASE_URL ?? '');
if (
  !['127.0.0.1', 'localhost'].includes(url.hostname) ||
  url.port !== '55439' ||
  url.pathname !== '/nova_qa'
)
  throw new Error('Utiliza únicamente nova_qa en el puerto 55439.');
try {
  for (const p of demoProducts)
    await prisma.product.upsert({
      where: { id: p.id },
      update: {},
      create: {
        ...p,
        images: {
          create: p.images.map((i) => ({
            id: randomUUID(),
            sampleUrl: i.url,
            alt: i.alt,
            position: i.position,
          })),
        },
        variants: { create: p.variants },
      },
    });
  await prisma.user.upsert({
    where: { email: 'admin@nova.test' },
    update: {},
    create: {
      id: randomUUID(),
      email: 'admin@nova.test',
      passwordHash: await hashPassword('NOVA-local-test-only-284!'),
    },
  });
  const id = '00000000-0000-4000-8000-00000000ff01';
  await prisma.shippingRate.upsert({
    where: { id },
    update: {},
    create: {
      id,
      zone: 'Madrid (prueba local)',
      country: 'ES',
      postalPrefixes: ['280'],
      priceCents: 500,
      approved: true,
    },
  });
  console.log('Fixtures locales listas. No representan productos ni tarifas del cliente.');
} finally {
  await prisma.$disconnect();
}
