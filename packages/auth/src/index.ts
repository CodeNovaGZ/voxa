// Cliente de autenticación de Voxa (Amazon Cognito), compartido por la app móvil y la web.
//
// Habla directamente con la API pública de Cognito usando fetch: no necesita librerías
// nativas, así que funciona igual en React Native y en el navegador.
// Cada app decide DÓNDE guardar la sesión (SecureStore en el móvil, localStorage en la web).

export interface AuthConfig {
  region: string; // us-east-2
  clientId: string; // App Client del User Pool (salida UserPoolClientId de SAM)
  storage: SessionStorage;
}

/** Dónde guardar la sesión entre aperturas de la app. */
export interface SessionStorage {
  get(): Promise<string | null>;
  set(value: string): Promise<void>;
  remove(): Promise<void>;
}

export interface Session {
  email: string;
  name?: string; // nombre que dio al registrarse (las cuentas anteriores no lo tienen)
  idToken: string; // la "manilla": se envía en Authorization: Bearer <idToken>
  refreshToken: string; // sirve para pedir una manilla nueva sin la contraseña
  expiresAt: number; // ms desde 1970: cuándo vence idToken
}

/** Error con un mensaje listo para mostrar al usuario. `code` es el tipo de error de Cognito. */
export class AuthError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

// Mensajes en español para los errores de Cognito que puede ver una persona
const MESSAGES: Record<string, string> = {
  UsernameExistsException: 'Ya existe una cuenta con este correo. Inicia sesión.',
  InvalidPasswordException: 'La contraseña debe tener al menos 8 caracteres y un número.',
  CodeMismatchException: 'El código no coincide. Revísalo e inténtalo de nuevo.',
  ExpiredCodeException: 'El código venció. Te enviamos uno nuevo.',
  NotAuthorizedException: 'Correo o contraseña incorrectos.',
  UserNotFoundException: 'Correo o contraseña incorrectos.',
  UserNotConfirmedException: 'Tu cuenta aún no está activada. Escribe el código que te enviamos al correo.',
  LimitExceededException: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  TooManyRequestsException: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  TooManyFailedAttemptsException: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  InvalidParameterException: 'Revisa el correo y la contraseña.',
  CodeDeliveryFailureException: 'No pudimos enviar el código a ese correo. Revisa que esté bien escrito.',
};

// Renovamos la manilla un poco antes de que venza (evita que falle una petición a mitad de camino)
const REFRESH_MARGIN_MS = 2 * 60 * 1000;

/** Lee los datos (payload) de un JWT sin verificarlo: la verificación la hace API Gateway. */
function decodeJwt(token: string): Record<string, unknown> {
  const part = token.split('.')[1] ?? '';
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function createAuthClient(config: AuthConfig) {
  const endpoint = `https://cognito-idp.${config.region}.amazonaws.com/`;
  let session: Session | null = null;
  let loaded = false;
  let refreshing: Promise<Session | null> | null = null;
  const listeners = new Set<(s: Session | null) => void>();

  // ─── Llamada a Cognito ──────────────────────────────────────────────────────
  async function call<T>(action: string, body: Record<string, unknown>): Promise<T> {
    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-amz-json-1.1',
          'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
        },
        body: JSON.stringify({ ClientId: config.clientId, ...body }),
      });
    } catch {
      throw new AuthError('Sin conexión. Revisa tu internet e inténtalo de nuevo.', 'NetworkError');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Cognito responde { __type: "...#CodeMismatchException", message: "..." }
      const code = String(data.__type ?? 'Unknown').split('#').pop()!;
      console.log(`[AUTH] ${action} falló:`, code, data.message);
      throw new AuthError(MESSAGES[code] ?? 'Algo salió mal. Inténtalo de nuevo.', code);
    }
    return data as T;
  }

  // ─── Sesión guardada ────────────────────────────────────────────────────────
  async function save(next: Session | null) {
    session = next;
    if (next) await config.storage.set(JSON.stringify(next));
    else await config.storage.remove();
    listeners.forEach((l) => l(session));
  }

  function fromTokens(result: { IdToken: string; RefreshToken?: string }, refreshToken?: string): Session {
    const claims = decodeJwt(result.IdToken);
    return {
      email: String(claims.email ?? ''),
      name: typeof claims.name === 'string' && claims.name.trim() ? claims.name.trim() : undefined,
      idToken: result.IdToken,
      refreshToken: result.RefreshToken ?? refreshToken ?? '',
      expiresAt: Number(claims.exp) * 1000,
    };
  }

  async function refresh(current: Session): Promise<Session | null> {
    try {
      const data = await call<{ AuthenticationResult: { IdToken: string } }>('InitiateAuth', {
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        AuthParameters: { REFRESH_TOKEN: current.refreshToken },
      });
      const next = fromTokens(data.AuthenticationResult, current.refreshToken);
      await save(next);
      return next;
    } catch (err) {
      // Sin internet: conservamos la sesión (se reintenta luego). Si Cognito la rechaza: cerrar sesión.
      if (err instanceof AuthError && err.code === 'NetworkError') throw err;
      await save(null);
      return null;
    }
  }

  return {
    /** Carga la sesión guardada (al abrir la app). */
    async load(): Promise<Session | null> {
      if (!loaded) {
        loaded = true;
        try {
          const raw = await config.storage.get();
          session = raw ? (JSON.parse(raw) as Session) : null;
        } catch {
          session = null;
        }
        listeners.forEach((l) => l(session));
      }
      return session;
    },

    get session() {
      return session;
    },

    /** Avisa cada vez que se inicia o se cierra sesión. Devuelve la función para dejar de escuchar. */
    subscribe(listener: (s: Session | null) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Crea la cuenta. Cognito envía un código de 6 dígitos al correo. */
    async signUp(name: string, email: string, password: string) {
      await call('SignUp', {
        Username: email.trim().toLowerCase(),
        Password: password,
        UserAttributes: [
          { Name: 'email', Value: email.trim().toLowerCase() },
          // Atributo estándar de Cognito: viaja dentro del idToken (saludo "Hola, Maicol")
          { Name: 'name', Value: name.trim() },
        ],
      });
    },

    /** Activa la cuenta con el código del correo. */
    async confirmSignUp(email: string, code: string) {
      await call('ConfirmSignUp', { Username: email.trim().toLowerCase(), ConfirmationCode: code.trim() });
    },

    /** Vuelve a enviar el código. */
    async resendCode(email: string) {
      await call('ResendConfirmationCode', { Username: email.trim().toLowerCase() });
    },

    /** Inicia sesión con correo y contraseña. */
    async signIn(email: string, password: string): Promise<Session> {
      const data = await call<{ AuthenticationResult: { IdToken: string; RefreshToken: string } }>('InitiateAuth', {
        AuthFlow: 'USER_PASSWORD_AUTH',
        AuthParameters: { USERNAME: email.trim().toLowerCase(), PASSWORD: password },
      });
      const next = fromTokens(data.AuthenticationResult);
      await save(next);
      return next;
    },

    /**
     * Manilla vigente para llamar a la API (la renueva si está por vencer).
     * Devuelve null si no hay sesión o si Cognito ya no la acepta.
     */
    async getIdToken(): Promise<string | null> {
      const current = session ?? (await this.load());
      if (!current) return null;
      if (Date.now() < current.expiresAt - REFRESH_MARGIN_MS) return current.idToken;
      // Varias peticiones a la vez comparten una sola renovación
      refreshing ??= refresh(current).finally(() => {
        refreshing = null;
      });
      return (await refreshing)?.idToken ?? null;
    },

    /** Cierra la sesión en este dispositivo. */
    async signOut() {
      await save(null);
    },
  };
}

export type AuthClient = ReturnType<typeof createAuthClient>;

/** Reglas de la contraseña (las mismas del User Pool en template.yaml), para avisar antes de enviar. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'Usa al menos 8 caracteres.';
  if (!/\d/.test(password)) return 'Incluye al menos un número.';
  return null;
}

/** Primer nombre para saludar ("Maicol Díaz" → "Maicol"). */
export function firstName(session: Session | null): string | null {
  return session?.name?.split(/\s+/)[0] || null;
}

/** Nombre para el registro: lo que falta, o null si está bien. */
export function nameProblem(name: string): string | null {
  if (!name.trim()) return 'Escribe tu nombre.';
  if (name.trim().length > 40) return 'Usa un nombre más corto.';
  return null;
}

export function isEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
}
