import 'server-only'
import { appendFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { sendWithResend } from './email-provider'

// El buzón local solo se puede activar fuera de producción.
export const testMailboxEnabled = () =>
  process.env.NODE_ENV !== 'production' && process.env.EMAIL_MODE === 'test'

export const emailConfigured = () =>
  testMailboxEnabled() || Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)

export async function sendEmail(
  to: string,
  subject: string,
  text: string,
  idempotencyKey?: string,
) {
  if (testMailboxEnabled()) {
    // Guardamos una línea por mensaje para poder leerlos en las pruebas.
    await mkdir(resolve('.qa'), { recursive: true })
    await appendFile(resolve('.qa/mailbox.jsonl'), JSON.stringify({ to, subject, text }) + '\n')
    return
  }
  if (!emailConfigured()) throw new Error('Correo no configurado')

  // El proveedor realiza el envío y comunica los errores a quien llamó al servicio.
  await sendWithResend(to, subject, text, idempotencyKey)
}
