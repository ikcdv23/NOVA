import 'server-only';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from '@better-auth/prisma-adapter';
import { prisma } from '@/lib/prisma';

export const customerAuthConfigured = () =>
  Boolean(
    process.env.BETTER_AUTH_SECRET &&
    process.env.BETTER_AUTH_URL &&
    process.env.RESEND_API_KEY &&
    process.env.EMAIL_FROM,
  );

async function sendLink(to: string, subject: string, url: string) {
  if (!customerAuthConfigured()) throw new Error('Correo no configurado');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [to],
      subject,
      text: `${subject}: ${url}`,
    }),
  });
  if (!response.ok) throw new Error('No se ha podido enviar el correo');
}

export function getCustomerAuth() {
  if (!customerAuthConfigured()) throw new Error('Acceso de clientes no configurado');
  return betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql', transaction: true }),
    user: { modelName: 'Customer' },
    session: { modelName: 'CustomerSession' },
    account: { modelName: 'CustomerAccount' },
    verification: { modelName: 'CustomerVerification' },
    rateLimit: {
      enabled: process.env.NODE_ENV === 'production',
      storage: 'database',
      modelName: 'CustomerRateLimit',
    },
    advanced: { cookiePrefix: 'nova_customer' },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 12,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) =>
        sendLink(user.email, 'Recuperar contraseña de NOVA', url),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) =>
        sendLink(user.email, 'Confirma tu correo en NOVA', url),
    },
  });
}
