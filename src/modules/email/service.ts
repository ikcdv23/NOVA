import 'server-only';
import { appendFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
export const testMailboxEnabled = () =>
  process.env.NODE_ENV !== 'production' && process.env.EMAIL_MODE === 'test';
export const emailConfigured = () =>
  testMailboxEnabled() || Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
export async function sendEmail(
  to: string,
  subject: string,
  text: string,
  idempotencyKey?: string,
) {
  if (testMailboxEnabled()) {
    await mkdir(resolve('.qa'), { recursive: true });
    await appendFile(resolve('.qa/mailbox.jsonl'), JSON.stringify({ to, subject, text }) + '\n');
    return;
  }
  if (!emailConfigured()) throw new Error('Correo no configurado');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text }),
  });
  if (!response.ok) throw new Error('No se ha podido enviar el correo');
}
