'use client';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { customerAuthClient } from '@/modules/customer/client';

export function CustomerForm({
  mode,
}: {
  mode: 'login' | 'register' | 'forgot' | 'reset' | 'verify';
}) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '')
      .trim()
      .toLowerCase();
    const password = String(form.get('password') ?? '');
    try {
      if (mode === 'login') {
        const result = await customerAuthClient.signIn.email({ email, password });
        if (result.error)
          setMessage('No se ha podido iniciar sesión. Revisa tus datos y confirma tu correo.');
        else {
          const next = new URLSearchParams(window.location.search).get('next');
          router.push(next === '/compra' ? next : '/cuenta');
          router.refresh();
        }
      } else if (mode === 'register') {
        const result = await customerAuthClient.signUp.email({
          name: String(form.get('name') ?? '').trim(),
          email,
          password,
        });
        setMessage(
          result.error
            ? 'No se ha podido crear la cuenta. Revisa los datos o inténtalo más tarde.'
            : 'Si el correo es válido, recibirás un enlace para confirmar tu cuenta.',
        );
      } else if (mode === 'forgot') {
        const result = await customerAuthClient.requestPasswordReset({
          email,
          redirectTo: '/cuenta/restablecer',
        });
        if (result.error) throw new Error('RESET_UNAVAILABLE');
        setMessage(
          'Si existe una cuenta con ese correo, recibirás un enlace para recuperar la contraseña.',
        );
      } else if (mode === 'verify') {
        const result = await customerAuthClient.sendVerificationEmail({
          email,
          callbackURL: '/cuenta/acceso',
        });
        if (result.error) throw new Error('VERIFY_UNAVAILABLE');
        setMessage('Si hay una cuenta pendiente de confirmar, recibirás un enlace en tu correo.');
      } else {
        const token = new URLSearchParams(window.location.search).get('token');
        if (!token) {
          setMessage('El enlace no es válido o ha caducado.');
          return;
        }
        const result = await customerAuthClient.resetPassword({ newPassword: password, token });
        setMessage(
          result.error
            ? 'El enlace no es válido o ha caducado.'
            : 'Contraseña cambiada. Ya puedes iniciar sesión.',
        );
      }
    } catch {
      setMessage('No se ha podido completar la operación. Inténtalo de nuevo más tarde.');
    } finally {
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className="login-form">
      {mode === 'register' && (
        <p>
          <label>
            Nombre <input name="name" required maxLength={100} autoComplete="name" />
          </label>
        </p>
      )}
      {mode !== 'reset' && (
        <p>
          <label>
            Correo electrónico{' '}
            <input name="email" type="email" required maxLength={254} autoComplete="email" />
          </label>
        </p>
      )}
      {mode !== 'forgot' && mode !== 'verify' && (
        <p>
          <label>
            Contraseña{' '}
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending
          ? 'Un momento…'
          : mode === 'login'
            ? 'Entrar'
            : mode === 'register'
              ? 'Crear cuenta'
              : mode === 'forgot' || mode === 'verify'
                ? 'Enviar enlace'
                : 'Cambiar contraseña'}
      </Button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
