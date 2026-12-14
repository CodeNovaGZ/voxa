import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { Layout } from './components/Layout'
import { Loading } from './components/ui'
import { useSession } from './lib/auth'
import { Login, Register, Verify } from './pages/Auth'

// Cada página se descarga cuando se abre (Recharts solo viaja con el dashboard)
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const Transactions = lazy(() => import('./pages/Transactions').then((m) => ({ default: m.Transactions })))
const Budgets = lazy(() => import('./pages/Budgets').then((m) => ({ default: m.Budgets })))
const Categories = lazy(() => import('./pages/Categories').then((m) => ({ default: m.Categories })))
const Insights = lazy(() => import('./pages/Insights').then((m) => ({ default: m.Insights })))

/** Panel protegido: sin sesión, va al login y recuerda a qué página quería entrar. */
function RequireAuth({ children }: { children: ReactNode }) {
  const session = useSession()
  const location = useLocation()
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return children
}

/** Login y registro: si ya hay sesión, directo al panel. */
function PublicOnly({ children }: { children: ReactNode }) {
  return useSession() ? <Navigate to="/" replace /> : children
}

const page = (element: ReactNode) => <Suspense fallback={<Loading />}>{element}</Suspense>

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="registro" element={<PublicOnly><Register /></PublicOnly>} />
        <Route path="verificar" element={<PublicOnly><Verify /></PublicOnly>} />
        <Route element={<RequireAuth><Layout /></RequireAuth>}>
          <Route index element={page(<Dashboard />)} />
          <Route path="movimientos" element={page(<Transactions />)} />
          <Route path="presupuestos" element={page(<Budgets />)} />
          <Route path="categorias" element={page(<Categories />)} />
          <Route path="insights" element={page(<Insights />)} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
