import { NavLink, Outlet } from 'react-router'

const NAV = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/movimientos', label: 'Movimientos', icon: '🧾' },
  { to: '/presupuestos', label: 'Presupuestos', icon: '🎯' },
  { to: '/categorias', label: 'Categorías', icon: '🏷️' },
  { to: '/insights', label: 'Insights', icon: '💡' },
]

export function Layout() {
  return (
    <div className="min-h-screen md:flex">
      {/* Navegación: barra lateral en escritorio, fila superior en móvil */}
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <div className="px-5 pt-5 pb-3">
          <p className="text-xl font-bold">🎙️ Voxa</p>
          <p className="text-xs text-ink-2">Panel financiero</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={{ pathname: item.to, search: window.location.search }}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap ${
                  isActive ? 'bg-brand font-semibold text-brand-ink' : 'text-ink-2 hover:bg-hover hover:text-ink'
                }`
              }
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
