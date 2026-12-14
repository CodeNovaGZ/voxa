import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { NavLink, Outlet } from 'react-router'
import { firstName } from '@voxa/auth'
import { Icon, type IconName } from './Icon'
import { Rufo } from './Rufo'
import { auth, useSession } from '../lib/auth'
import { setTheme, useTheme, type ThemeChoice } from '../lib/theme'

const THEMES: Array<{ value: ThemeChoice; label: string; icon: IconName }> = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Oscuro', icon: 'moon' },
  { value: 'system', label: 'Como el sistema', icon: 'monitor' },
]

const NAV: Array<{ to: string; label: string; icon: IconName }> = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/movimientos', label: 'Movimientos', icon: 'receipt' },
  { to: '/presupuestos', label: 'Presupuestos', icon: 'target' },
  { to: '/categorias', label: 'Categorías', icon: 'tag' },
  { to: '/insights', label: 'Insights', icon: 'bulb' },
]

export function Layout() {
  return (
    <div className="min-h-screen">
      {/* Franja superior: marca a la izquierda, cuenta a la derecha */}
      <header className="sticky top-0 z-20 bg-page/85 px-4 backdrop-blur-md md:px-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 py-3">
          <span className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" width={34} height={34} className="rounded-[10px]" />
            <span className="text-base font-semibold tracking-tight">Voxa</span>
          </span>
          <AccountMenu />
        </div>
      </header>

      {/* pb-32: espacio para que el dock no tape el final de la página */}
      <main className="px-4 pt-2 pb-32 md:px-10">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>

      <Dock />
    </div>
  )
}

/**
 * Navegación: dock flotante abajo al centro, como el dock de voz de la app móvil.
 * La sección actual muestra su nombre y una píldora naranja que se desliza hacia ella
 * (CSS anchor positioning en index.css). Son enlaces normales: se recorren con Tab.
 */
function Dock() {
  return (
    <nav aria-label="Secciones" className="voxa-dock">
      <ul>
        {NAV.map((item) => (
          <li key={item.to}>
            <NavLink
              to={{ pathname: item.to, search: window.location.search }}
              end={item.to === '/'}
              data-label={item.label}
            >
              <Icon name={item.icon} size={20} />
              <span className="voxa-dock-label">
                <span>{item.label}</span>
              </span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/**
 * Menú de la cuenta (popover nativo): nombre y correo, y "Cerrar sesión".
 * El navegador lo cierra con Escape o clic fuera y devuelve el foco al botón.
 */
function AccountMenu() {
  const session = useSession()
  const theme = useTheme()
  const name = firstName(session)
  const triggerId = useId()
  const themeLabelId = useId()
  const menuId = useId().replace(/:/g, '') // los id con ":" no sirven en popovertarget
  const menuRef = useRef<HTMLDivElement>(null)
  const viaKeyboard = useRef(false)
  const [open, setOpen] = useState(false)

  // Navegadores sin focusgroup: roles de menú a mano (con focusgroup el navegador los infiere)
  // y flechas arriba/abajo, Inicio y Fin para moverse entre opciones
  useEffect(() => {
    if ('focusGroup' in HTMLElement.prototype) return
    const group = menuRef.current?.querySelector<HTMLElement>('[focusgroup]')
    if (!group) return
    group.setAttribute('role', 'menu')
    group.querySelectorAll('button:not([role])').forEach((b) => b.setAttribute('role', 'menuitem'))
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      const items = [...group.querySelectorAll<HTMLButtonElement>('button')]
      const current = items.indexOf(document.activeElement as HTMLButtonElement)
      if (current < 0) return
      const next =
        event.key === 'Home' ? 0
        : event.key === 'End' ? items.length - 1
        : (current + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length
      event.preventDefault()
      items[next].focus({ preventScroll: true })
    }
    group.addEventListener('keydown', onKey)
    return () => group.removeEventListener('keydown', onKey)
  }, [])

  const firstItem = () => menuRef.current?.querySelector<HTMLElement>('[focusgroup] button')

  // Abrir con teclado entra al menú; con el mouse, el foco se queda en el botón
  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') viaKeyboard.current = true
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (open) firstItem()?.focus()
      else {
        viaKeyboard.current = true
        menuRef.current?.showPopover({ source: e.currentTarget } as ShowPopoverOptions)
      }
    }
  }

  return (
    <>
      <button
        id={triggerId}
        type="button"
        popoverTarget={menuId}
        aria-haspopup="menu"
        aria-expanded={open}
        onPointerDown={() => (viaKeyboard.current = false)}
        onKeyDown={onTriggerKeyDown}
        className="voxa-account-trigger flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-sm font-medium hover:bg-hover"
      >
        <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-surface-2">
          <Rufo mood="neutral" size={28} />
        </span>
        <span className="max-w-32 truncate">{name ?? 'Tu cuenta'}</span>
        <Icon name="chevronDown" size={16} className="voxa-chevron text-ink-2" />
      </button>

      <div
        id={menuId}
        ref={menuRef}
        popover="auto"
        className="voxa-menu"
        onToggle={(e) => {
          const isOpen = (e.nativeEvent as ToggleEvent).newState === 'open'
          setOpen(isOpen)
          if (isOpen && viaKeyboard.current) firstItem()?.focus()
          viaKeyboard.current = false
        }}
      >
        <div className="border-b border-line px-4 pt-3 pb-3">
          {session?.name && <p className="truncate text-sm font-semibold">{session.name}</p>}
          <p className="truncate text-xs text-ink-2">{session?.email}</p>
        </div>
        <div {...({ focusgroup: 'menu nomemory' } as object)} aria-labelledby={triggerId} className="p-1.5">
          {/* Tema: elegir no cierra el menú, así se ve el cambio y se puede probar otro */}
          <p id={themeLabelId} className="px-3 pt-1.5 pb-1 text-xs font-medium text-ink-2">
            Tema
          </p>
          <div role="group" aria-labelledby={themeLabelId}>
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="menuitemradio"
                aria-checked={theme === t.value}
                onPointerMove={(e) => e.currentTarget.focus()}
                onClick={() => setTheme(t.value)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-hover focus-visible:bg-hover"
              >
                <Icon name={t.icon} size={18} className="text-ink-2" />
                {t.label}
              </button>
            ))}
          </div>
          <hr aria-hidden="true" className="my-1.5 border-line" />
          <button
            type="button"
            onPointerMove={(e) => e.currentTarget.focus()}
            onClick={() => auth.signOut()}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-hover focus-visible:bg-hover"
          >
            <Icon name="logout" size={18} className="text-ink-2" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </>
  )
}
