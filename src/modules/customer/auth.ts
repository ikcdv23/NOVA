import 'server-only';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from '@better-auth/prisma-adapter';
import { prisma } from '@/lib/prisma';
import { sendEmail, emailConfigured } from '@/modules/email/service';

export const customerAuthConfigured = () =>
  Boolean(process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_URL && emailConfigured());

async function sendLink(to: string, subject: string, url: string) {
  await sendEmail(to, subject, `${subject}: ${url}`);
}

export function getCustomerAuth(backgroundHandler?: (promise: Promise<unknown>) => void) {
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
    advanced: {
      cookiePrefix: 'nova_customer',
      ...(backgroundHandler ? { backgroundTasks: { handler: backgroundHandler } } : {}),
    },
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
