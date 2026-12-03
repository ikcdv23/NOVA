import { toNextJsHandler } from 'better-auth/next-js';
import { after } from 'next/server';
import { getCustomerAuth, customerAuthConfigured } from '@/modules/customer/auth';

export async function GET(request: Request) {
  if (!customerAuthConfigured()) return new Response('Acceso no disponible', { status: 503 });
  return toNextJsHandler(getCustomerAuth(deferEmail)).GET(request);
}
export async function POST(request: Request) {
  if (!customerAuthConfigured()) return new Response('Acceso no disponible', { status: 503 });
  return toNextJsHandler(getCustomerAuth(deferEmail)).POST(request);
}

function deferEmail(promise: Promise<unknown>) {
  after(async () => {
    try {
      await promise;
    } catch {
      console.error('No se pudo entregar un correo de acceso; se puede solicitar otro enlace.');
    }
  });
}
