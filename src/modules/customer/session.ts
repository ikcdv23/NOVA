import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { customerAuthConfigured, getCustomerAuth } from './auth';
export async function requireCustomer() {
  if (!customerAuthConfigured()) redirect('/cuenta/acceso');
  const session = await getCustomerAuth().api.getSession({ headers: await headers() });
  if (!session?.user.emailVerified) redirect('/cuenta/acceso');
  return session.user;
}
