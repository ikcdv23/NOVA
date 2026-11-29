import { toNextJsHandler } from 'better-auth/next-js';
import { getCustomerAuth, customerAuthConfigured } from '@/modules/customer/auth';

export async function GET(request: Request) {
  if (!customerAuthConfigured()) return new Response('Acceso no disponible', { status: 503 });
  return toNextJsHandler(getCustomerAuth()).GET(request);
}
export async function POST(request: Request) {
  if (!customerAuthConfigured()) return new Response('Acceso no disponible', { status: 503 });
  return toNextJsHandler(getCustomerAuth()).POST(request);
}
