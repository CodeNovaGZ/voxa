import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { AuthError, isEmail, nameProblem, passwordProblem } from '@voxa/auth'
import { auth } from '../lib/auth'
import { Rufo, type RufoMood } from '../components/Rufo'
import { Button, Field, FormError, inputClass } from '../components/ui'

// ─── Marco común: Rufo, título y tarjeta centrada ─────────────────────────────

function AuthFrame({ mood, title, subtitle, children, footer }: {
  mood: RufoMood
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Rufo mood={mood} size={88} />
          <h1 className="mt-4 text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-ink-2">{subtitle}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6">{children}</div>
        <p className="mt-5 text-center text-sm text-ink-2">{footer}</p>
      </div>
    </main>
  )
}

const linkClass = 'font-medium text-ink underline-offset-4 hover:underline'
const errorText = (err: unknown) => (err instanceof AuthError ? err.message : 'Algo salió mal. Inténtalo de nuevo.')

// ─── Iniciar sesión ───────────────────────────────────────────────────────────

export function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // A dónde volver después de entrar (la página que pidió sesión)
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return setError('Escribe un correo válido.')
    setBusy(true)
    setError(null)
    try {
      await auth.signIn(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof AuthError && err.code === 'UserNotConfirmedException') {
        // Cuenta creada pero sin activar: mandamos un código nuevo y pasamos a escribirlo
        await auth.resendCode(email).catch(() => {})
        navigate(`/verificar?email=${encodeURIComponent(email)}`, { state: { password } })
        return
      }
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <AuthFrame
      mood="neutral"
      title="Hola de nuevo"
      subtitle="Entra para ver tus gastos y presupuestos."
      footer={<>¿No tienes cuenta? <Link to="/registro" className={linkClass}>Crea una</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {params.get('activada') && (
          <p className="rounded-xl bg-brand-soft px-3 py-2 text-sm text-ink" role="status">
            Tu cuenta está activada. Inicia sesión.
          </p>
        )}
        <Field label="Correo">
          <input className={inputClass} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </Field>
        <Field label="Contraseña">
          <input className={inputClass} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error && <FormError>{error}</FormError>}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Entrando…' : 'Iniciar sesión'}
        </Button>
      </form>
    </AuthFrame>
  )
}

// ─── Crear cuenta ─────────────────────────────────────────────────────────────

export function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const badName = nameProblem(name)
    if (badName) return setError(badName)
    if (!isEmail(email)) return setError('Escribe un correo válido.')
    const problem = passwordProblem(password)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      await auth.signUp(name, email, password)
      // La contraseña viaja en memoria a la página del código, para entrar solo al activar
      navigate(`/verificar?email=${encodeURIComponent(email)}`, { state: { password } })
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <AuthFrame
      mood="celebrando"
      title="Crea tu cuenta"
      subtitle="La misma cuenta sirve en la app y en este panel."
      footer={<>¿Ya tienes cuenta? <Link to="/login" className={linkClass}>Inicia sesión</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nombre" hint="Así te saludará Voxa.">
          <input className={inputClass} type="text" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </Field>
        <Field label="Correo">
          <input className={inputClass} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Contraseña" hint="Al menos 8 caracteres y un número.">
          <input className={inputClass} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error && <FormError>{error}</FormError>}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Creando cuenta…' : 'Crear cuenta'}
        </Button>
      </form>
    </AuthFrame>
  )
}

// ─── Activar la cuenta con el código del correo ───────────────────────────────

export function Verify() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const password = (location.state as { password?: string } | null)?.password
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(code.trim())) return setError('El código tiene 6 números.')
    setBusy(true)
    setError(null)
    try {
      await auth.confirmSignUp(email, code)
      if (password) {
        // Venimos del registro: entramos directo
        await auth.signIn(email, password)
        navigate('/', { replace: true })
      } else {
        navigate(`/login?email=${encodeURIComponent(email)}&activada=1`, { replace: true })
      }
    } catch (err) {
      if (err instanceof AuthError && err.code === 'ExpiredCodeException') await auth.resendCode(email).catch(() => {})
      setError(errorText(err))
      setBusy(false)
    }
  }

  const resend = async () => {
    setError(null)
    try {
      await auth.resendCode(email)
      setNotice('Te enviamos un código nuevo.')
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <AuthFrame
      mood="escuchando"
      title="Revisa tu correo"
      subtitle={email ? `Escribe el código de 6 números que enviamos a ${email}.` : 'Escribe el código de 6 números que te enviamos.'}
      footer={<Link to="/login" className={linkClass}>Volver a iniciar sesión</Link>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Código">
          <input
            className={`${inputClass} text-center text-lg tracking-[0.4em] tabular`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            required
            autoFocus
          />
        </Field>
        {error && <FormError>{error}</FormError>}
        {notice && !error && <p className="text-sm text-success-text" role="status">{notice}</p>}
        <Button type="submit" disabled={busy || !email} className="w-full">
          {busy ? 'Activando…' : 'Activar cuenta'}
        </Button>
        <Button type="button" variant="quiet" onClick={resend} disabled={!email} className="w-full">
          Enviar otro código
        </Button>
      </form>
    </AuthFrame>
  )
}
