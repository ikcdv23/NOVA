import 'server-only'
import { Resend } from 'resend'

// Este proveedor solo se ocupa de entregar mensajes mediante Resend.
export async function sendWithResend(
  to: string,
  subject: string,
  text: string,
  idempotencyKey?: string,
) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!apiKey || !from) throw new Error('Correo no configurado')

  const resend = new Resend(apiKey)
  // La clave de idempotencia identifica un envío cuando hay que reintentar.
  const { error } = await resend.emails.send(
    { from, to: [to], subject, text },
    { idempotencyKey, signal: AbortSignal.timeout(15000) },
  )

  // Resend puede devolver un error sin lanzar una excepción, por eso lo comprobamos.
  if (error) throw new Error('No se ha podido enviar el correo')
}
