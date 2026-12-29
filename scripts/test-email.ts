import { sendEmail } from '../src/modules/email/service'

// El primer argumento tras el nombre del archivo es el destinatario.
const recipient = process.argv[2]
if (!recipient) throw new Error('Indica el correo destinatario como argumento.')

await sendEmail(recipient, 'Prueba de NOVA', 'Este es un correo de prueba de NOVA.')
console.log('La solicitud de envío se ha completado.')
