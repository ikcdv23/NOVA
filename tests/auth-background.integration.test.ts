import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

test(
  'la recuperación responde sin esperar al transporte de correo',
  { skip: !process.env.NOVA_TEST_DATABASE_URL },
  async () => {
    process.env.DATABASE_URL = process.env.NOVA_TEST_DATABASE_URL;
    process.env.BETTER_AUTH_SECRET = 'background-test-secret-more-than-32-characters';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    process.env.RESEND_API_KEY = 'qa-test';
    process.env.EMAIL_FROM = 'test@example.test';
    const { prisma } = await import('../src/lib/prisma');
    const { getCustomerAuth } = await import('../src/modules/customer/auth');
    const id = randomUUID(),
      email = `${id}@example.test`;
    const originalFetch = globalThis.fetch;
    const pending: Promise<unknown>[] = [];
    let release!: () => void;
    const blocked = new Promise<void>((resolve) => {
      release = resolve;
    });
    globalThis.fetch = async () => {
      await blocked;
      return new Response('{}', { status: 200 });
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await prisma.customer.create({ data: { id, email, name: 'Prueba', emailVerified: true } });
      const auth = getCustomerAuth((promise) => {
        pending.push(promise);
      });
      const response = await Promise.race([
        auth.handler(
          new Request('http://localhost:3000/api/auth/request-password-reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' },
            body: JSON.stringify({ email, redirectTo: 'http://localhost:3000/cuenta/restablecer' }),
          }),
        ),
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), 5000);
        }),
      ]);
      assert.ok(response, 'La respuesta no depende de la entrega del correo');
      assert.equal(response.status, 200);
      assert.equal(pending.length, 1);
      release();
      await Promise.all(pending);
    } finally {
      if (timer) clearTimeout(timer);
      release();
      globalThis.fetch = originalFetch;
      await prisma.customer.deleteMany({ where: { id } });
      await prisma.$disconnect();
    }
  },
);
