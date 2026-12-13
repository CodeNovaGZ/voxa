import { NavLink, Outlet } from 'react-router'
import { Icon, type IconName } from './Icon'
import { auth, useSession } from '../lib/auth'

const NAV: Array<{ to: string; label: string; icon: IconName }> = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/movimientos', label: 'Movimientos', icon: 'receipt' },
  { to: '/presupuestos', label: 'Presupuestos', icon: 'target' },
  { to: '/categorias', label: 'Categorías', icon: 'tag' },
  { to: '/insights', label: 'Insights', icon: 'bulb' },
]

export function Layout() {
  const session = useSession()
  return (
    <div className="min-h-screen md:flex">
      {/* Navegación: barra lateral en escritorio, fila superior en móvil */}
      <aside className="flex flex-col border-b border-line bg-surface md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center gap-3 px-5 pt-5 pb-4">
          <img src="/favicon.svg" alt="" width={40} height={40} className="rounded-[11px]" />
          <span>
            <span className="block text-base leading-tight font-semibold">Voxa</span>
            <span className="block text-xs text-ink-2">Panel financiero</span>
          </span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col" aria-label="Secciones">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={{ pathname: item.to, search: window.location.search }}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors ${
                  isActive ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-2 hover:bg-hover hover:text-ink'
                }`
              }
            >
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Cuenta: abajo en escritorio, al final de la fila en móvil */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line px-5 py-3 md:py-4">
          <span className="min-w-0" title={session?.email}>
            {session?.name && <span className="block truncate text-sm font-medium text-ink">{session.name}</span>}
            <span className="block truncate text-xs text-ink-2">{session?.email}</span>
          </span>
          <button
            onClick={() => auth.signOut()}
            className="shrink-0 rounded-full px-3 py-1.5 text-sm text-ink-2 hover:bg-hover hover:text-ink"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
