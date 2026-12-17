import 'server-only';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/modules/email/service';
import { money } from '@/config/store';

// Pedido y aviso se guardan juntos. El envío del correo ocurre después del commit.
export async function deliverOrderNotifications(orderId: string) {
 
}
