import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

test(
  'registro exige verificar el correo antes de iniciar sesión',
  { skip: !process.env.NOVA_TEST_DATABASE_URL },
  async () => {
    process.env.DATABASE_URL = process.env.NOVA_TEST_DATABASE_URL;
    process.env.BETTER_AUTH_SECRET = 'test-secret-with-more-than-32-characters';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    process.env.RESEND_API_KEY = 'test-key';
    process.env.EMAIL_FROM = 'NOVA <test@example.test>';
    const email = `${randomUUID()}@example.test`;
    const password = 'a-long-test-password';
    let verificationUrl = '';
    const originalFetch = globalThis.fetch;
    const previousNodeEnv = process.env.NODE_ENV;
    globalThis.fetch = async (input, init) => {
      if (String(input) !== 'https://api.resend.com/emails') return originalFetch(input, init);
      const body = JSON.parse(String(init?.body));
      verificationUrl = body.text.match(/https?:\/\/\S+/)?.[0] ?? '';
      return new Response('{}', { status: 200 });
    };
    const { getCustomerAuth } = await import('../src/modules/customer/auth');
    const customerAuth = getCustomerAuth();
    const { prisma } = await import('../src/lib/prisma');
    const request = (path: string, body: unknown) =>
      customerAuth.handler(
        new Request(`http://localhost:3000/api/auth/${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' },
          body: JSON.stringify(body),
        }),
      );
    try {
      const signup = await request('sign-up/email', { name: 'Cliente de prueba', email, password });
      assert.equal(signup.status, 200, await signup.clone().text());
      assert.ok(verificationUrl);
      const before = await request('sign-in/email', { email, password });
      assert.notEqual(before.status, 200);
      const verification = await customerAuth.handler(new Request(verificationUrl));
      assert.ok(verification.status === 200 || verification.status === 302);
      const login = await request('sign-in/email', { email, password });
      assert.equal(login.status, 200, await login.clone().text());
      assert.ok(login.headers.get('set-cookie')?.includes('nova_customer'));
      const cookie = login.headers
        .getSetCookie()
        .map((value) => value.split(';')[0])
        .join('; ');
      const sessionResponse = () =>
        customerAuth.handler(
          new Request('http://localhost:3000/api/auth/get-session', { headers: { cookie } }),
        );
      const session = await (await sessionResponse()).json();
      assert.equal(session.user.email, email);
      verificationUrl = '';
      const recovery = await request('request-password-reset', {
        email,
        redirectTo: 'http://localhost:3000/cuenta/restablecer',
      });
      assert.equal(recovery.status, 200);
      assert.ok(verificationUrl);
      const recoveryLink = await customerAuth.handler(new Request(verificationUrl));
      const location = recoveryLink.headers.get('location');
      assert.ok(location);
      const token = new URL(location).searchParams.get('token');
      assert.ok(token);
      const reset = await request('reset-password', {
        newPassword: 'another-long-password',
        token,
      });
      assert.equal(reset.status, 200, await reset.clone().text());
      assert.equal(await (await sessionResponse()).json(), null);
      assert.notEqual((await request('sign-in/email', { email, password })).status, 200);
      assert.equal(
        (await request('sign-in/email', { email, password: 'another-long-password' })).status,
        200,
      );
      Reflect.set(process.env, 'NODE_ENV', 'production');
      const productionAuth = getCustomerAuth();
      await prisma.customerRateLimit.deleteMany({ where: { key: { contains: '192.0.2.10' } } });
      const attempt = () =>
        productionAuth.handler(
          new Request('http://localhost:3000/api/auth/sign-in/email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'http://localhost:3000',
              'x-forwarded-for': '192.0.2.10',
            },
            body: JSON.stringify({ email, password: 'incorrect-password' }),
          }),
        );
      const statuses = [];
      for (let i = 0; i < 4; i++) statuses.push((await attempt()).status);
      assert.equal(statuses[3], 429);
    } finally {
      if (previousNodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV');
      else Reflect.set(process.env, 'NODE_ENV', previousNodeEnv);
      globalThis.fetch = originalFetch;
      await prisma.customer.deleteMany({ where: { email } });
      await prisma.customerRateLimit.deleteMany({ where: { key: { contains: '192.0.2.10' } } });
      await prisma.$disconnect();
    }
  },
);
