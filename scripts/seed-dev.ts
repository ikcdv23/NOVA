import { randomUUID } from 'node:crypto';
import { hashPassword as hashCustomerPassword } from 'better-auth/crypto';
import { z } from 'zod';
import { prisma } from '../src/lib/prisma';
import { hashPassword as hashAdminPassword } from '../src/modules/auth/password';
import { shippingForSpain } from '../src/modules/cart/logic';
import { demoProducts } from '../src/modules/catalog/demo';

const target = URL.parse(process.env.DATABASE_URL ?? '');
if (
  process.env.NODE_ENV === 'production' ||
  !target ||
  !['postgres:', 'postgresql:'].includes(target.protocol) ||
  !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
  target.searchParams.has('host') ||
  !target.pathname.slice(1)
) {
  throw new Error('El seeder requiere DATABASE_URL con una base PostgreSQL local de desarrollo.');
}

const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--pedidos')) {
  throw new Error('Uso: pnpm db:seed:dev [--pedidos]');
}

const email = 'cliente@nova.test';
const customerId = 'nova-dev-customer';
const customerPassword = process.env.SEED_CUSTOMER_PASSWORD ?? 'Nova-Cliente-Local-2026!';
const address = {
  name: 'Cliente de desarrollo',
  address: 'Calle de Ejemplo 10',
  city: 'Madrid',
  postalCode: '28001',
  country: 'ES',
};

const catalog = demoProducts.map((product) => ({
  ...product,
  id: product.id.replace(/^00000000/, 'd3e10000'),
  slug: 'dev-' + product.slug,
  name: '[DEV] ' + product.name,
}));

const shoes = {
  collection: 'nueva',
  category: 'Calzado',
  saleCondition: 'NEW',
  priceCents: 5200,
  description: 'Calzado ficticio para probar el catálogo y el carrito de desarrollo.',
  measurements: 'Longitud interior aproximada de 25 cm en talla EU 39.',
  condition: 'Nueva con etiquetas',
  published: true,
  featured: false,
  images: [],
} as const;

const products = [
  ...catalog.map((product) =>
    product.category === 'Accesorios'
      ? ({
          ...product,
          collection: 'nueva',
          saleCondition: 'NEW',
          condition: 'Nueva con etiquetas',
          description: 'Gorra ajustable de ejemplo para probar el filtro de accesorios.',
        } as const)
      : product,
  ),
  {
    ...shoes,
    id: 'd3e10000-0000-4000-8000-000000000101',
    slug: 'dev-zapatillas-mujer',
    name: '[DEV] Zapatillas de mujer',
    gender: 'FEMALE' as const,
    variants: [
      { size: '38', stock: 0 },
      { size: '39', stock: 5 },
    ],
  },
  {
    ...shoes,
    id: 'd3e10000-0000-4000-8000-000000000102',
    slug: 'dev-zapatillas-hombre',
    name: '[DEV] Zapatillas de hombre',
    gender: 'MALE' as const,
    variants: [
      { size: '42', stock: 4 },
      { size: '43', stock: 0 },
    ],
  },
];

const adminSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(8).max(128),
});

try {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const admin =
    adminEmail && adminPassword
      ? adminSchema.parse({ email: adminEmail, password: adminPassword })
      : undefined;

  const summary = await prisma.$transaction(async (tx) => {
    let createdProducts = 0;
    for (const { variants, images, ...product } of products) {
      // Saltamos fichas existentes, incluso si se editaron el nombre, las fotos o el stock.
      if (
        await tx.product.findFirst({ where: { OR: [{ id: product.id }, { slug: product.slug }] } })
      ) {
        continue;
      }
      await tx.product.create({
        data: {
          ...product,
          variants: { create: variants.map((variant, position) => ({ ...variant, position })) },
          images: {
            create: images.map(({ url, alt, position }) => ({
              id: randomUUID(),
              sampleUrl: url,
              alt,
              position,
            })),
          },
        },
      });
      createdProducts++;
    }

    const existing = await tx.customer.findFirst({
      where: { OR: [{ id: customerId }, { email }] },
    });
    if (!existing) {
      z.string().min(12).max(128).parse(customerPassword);
      await tx.customer.create({
        data: {
          id: customerId,
          name: address.name,
          email,
          emailVerified: true,
          accounts: {
            create: {
              id: randomUUID(),
              accountId: customerId,
              providerId: 'credential',
              password: await hashCustomerPassword(customerPassword),
            },
          },
          addresses: { create: address },
        },
      });
    }

    let createdAdmin = false;
    if (admin && !(await tx.user.findUnique({ where: { email: admin.email } }))) {
      await tx.user.create({
        data: {
          id: randomUUID(),
          email: admin.email,
          passwordHash: await hashAdminPassword(admin.password),
        },
      });
      createdAdmin = true;
    }

    let createdOrders = 0;
    const seedCustomerAvailable =
      !existing || (existing.id === customerId && existing.email === email);
    if (args.includes('--pedidos') && seedCustomerAvailable) {
      // Son pedidos históricos de prueba. Carecen de sesión de Stripe y de reservas activas.
      for (const [id, status] of [
        ['d3e10000-0000-4000-8000-000000001001', 'PAID'],
        ['d3e10000-0000-4000-8000-000000001002', 'CANCELED'],
      ] as const) {
        if (await tx.order.findUnique({ where: { id } })) continue;
        const price = 4500;
        const shipping = shippingForSpain(1);
        await tx.order.create({
          data: {
            id,
            status,
            paymentStatus: status,
            customerId,
            email,
            shippingName: address.name,
            shippingAddress: address,
            shippingZone: 'España',
            subtotalCents: price,
            shippingCents: shipping,
            totalCents: price + shipping,
            items: {
              create: {
                id: randomUUID(),
                productName: '[DEV] Camisa Oxford',
                size: 'M',
                quantity: 1,
                unitPriceCents: price,
              },
            },
          },
        });
        createdOrders++;
      }
    }

    return {
      createdProducts,
      createdAdmin,
      createdCustomer: !existing,
      seedCustomerAvailable,
      createdOrders,
    };
  });

  console.log(
    `Productos nuevos: ${summary.createdProducts}. Pedidos de ejemplo nuevos: ${summary.createdOrders}.`,
  );
  if (summary.createdCustomer) console.log(`Cliente de desarrollo creado: ${email}.`);
  else if (summary.seedCustomerAvailable) console.log(`Cliente de desarrollo existente: ${email}.`);
  else console.log('La cuenta de ejemplo coincide con una cuenta existente. Se ha conservado.');
  if (summary.createdAdmin) console.log(`Administrador creado: ${admin?.email}.`);
  else if (admin) console.log('El administrador ya existe. Se ha conservado su contraseña.');
  else
    console.log('Configura ADMIN_EMAIL y ADMIN_PASSWORD si quieres crear un administrador local.');
} finally {
  await prisma.$disconnect();
}
