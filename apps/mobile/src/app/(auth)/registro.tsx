import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { AuthError, isEmail, nameProblem, passwordProblem } from '@voxa/auth';

import { AuthFrame, FormMessage, TextLink } from '@/components/auth-frame';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { AppText } from '@/components/app-text';
import { auth, pending } from '@/services/auth';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    const badName = nameProblem(name);
    if (badName) return setError(badName);
    if (!isEmail(email)) return setError('Escribe un correo válido.');
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await auth.signUp(name, email, password);
      pending.set(password);
      setBusy(false);
      router.push({ pathname: '/verificar', params: { email: email.trim().toLowerCase() } });
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Algo salió mal. Inténtalo de nuevo.');
      setBusy(false);
    }
  };

  return (
    <AuthFrame
      mood="celebrando"
      title="Crea tu cuenta"
      subtitle="La misma cuenta sirve en la app y en el panel web."
      footer={
        <>
          <AppText variant="footnote" color="ink2">
            ¿Ya tienes cuenta?
          </AppText>
          <TextLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>Inicia sesión</TextLink>
        </>
      }
    >
      <TextField
        label="Nombre"
        hint="Así te saludará Voxa."
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        maxLength={40}
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={emailRef}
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
        hint="Al menos 8 caracteres y un número."
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error && <FormMessage>{error}</FormMessage>}
      <Button title={busy ? 'Creando cuenta…' : 'Crear cuenta'} loading={busy} onPress={submit} />
    </AuthFrame>
  );
}
