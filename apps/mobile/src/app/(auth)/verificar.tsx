import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AuthError } from '@voxa/auth';

import { AuthFrame, FormMessage, TextLink } from '@/components/auth-frame';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { auth, pending } from '@/services/auth';

export default function Verify() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!/^\d{6}$/.test(code)) return setError('El código tiene 6 números.');
    setBusy(true);
    setError(null);
    try {
      await auth.confirmSignUp(email, code);
      const password = pending.take();
      if (password) {
        // Venimos del registro: entramos directo (el layout raíz cambia solo al chat)
        await auth.signIn(email, password);
      } else {
        router.replace({ pathname: '/login', params: { email, activada: '1' } });
      }
    } catch (err) {
      if (err instanceof AuthError && err.code === 'ExpiredCodeException') await auth.resendCode(email).catch(() => {});
      setError(err instanceof AuthError ? err.message : 'Algo salió mal. Inténtalo de nuevo.');
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    try {
      await auth.resendCode(email);
      setNotice('Te enviamos un código nuevo.');
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'No pudimos reenviar el código.');
    }
  };

  return (
    <AuthFrame
      mood="escuchando"
      title="Revisa tu correo"
      subtitle={`Escribe el código de 6 números que enviamos a ${email}.`}
      footer={
        <>
          <TextLink onPress={resend}>Enviar otro código</TextLink>
          <TextLink onPress={() => router.replace('/login')}>Volver a iniciar sesión</TextLink>
        </>
      }
    >
      <TextField
        label="Código"
        value={code}
        onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
        returnKeyType="go"
        onSubmitEditing={submit}
        style={{ textAlign: 'center', letterSpacing: 8, fontVariant: ['tabular-nums'] }}
      />
      {error && <FormMessage>{error}</FormMessage>}
      {notice && !error && <FormMessage tone="info">{notice}</FormMessage>}
      <Button title={busy ? 'Activando…' : 'Activar cuenta'} loading={busy} onPress={submit} />
    </AuthFrame>
  );
}
