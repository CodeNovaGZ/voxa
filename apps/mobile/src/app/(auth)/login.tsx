import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { AuthError, isEmail } from '@voxa/auth';

import { AuthFrame, FormMessage, TextLink } from '@/components/auth-frame';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { AppText } from '@/components/app-text';
import { auth, pending } from '@/services/auth';

export default function Login() {
  const params = useLocalSearchParams<{ email?: string; activada?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    if (!isEmail(email)) return setError('Escribe un correo válido.');
    if (!password) return setError('Escribe tu contraseña.');
    setBusy(true);
    setError(null);
    try {
      // Al guardarse la sesión, el layout raíz cambia solo al chat
      await auth.signIn(email, password);
    } catch (err) {
      if (err instanceof AuthError && err.code === 'UserNotConfirmedException') {
        // Cuenta sin activar: mandamos un código nuevo y pasamos a escribirlo
        await auth.resendCode(email).catch(() => {});
        pending.set(password);
        setBusy(false);
        router.push({ pathname: '/verificar', params: { email } });
        return;
      }
      setError(err instanceof AuthError ? err.message : 'Algo salió mal. Inténtalo de nuevo.');
      setBusy(false);
    }
  };

  return (
    <AuthFrame
      mood="neutral"
      title="Hola de nuevo"
      subtitle="Entra para seguir anotando tus gastos con la voz."
      footer={
        <>
          <AppText variant="footnote" color="ink2">
            ¿No tienes cuenta?
          </AppText>
          {/* push (no replace): el botón Atrás de Android vuelve aquí en vez de cerrar la app */}
          <TextLink onPress={() => router.push('/registro')}>Crea una</TextLink>
        </>
      }
    >
      {params.activada && <FormMessage tone="info">Tu cuenta está activada. Inicia sesión.</FormMessage>}
      <TextField
        label="Correo"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={passwordRef}
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error && <FormMessage>{error}</FormMessage>}
      <Button title={busy ? 'Entrando…' : 'Iniciar sesión'} loading={busy} onPress={submit} />
    </AuthFrame>
  );
}
