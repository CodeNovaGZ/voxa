import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import './index.css'
import { Layout } from './components/Layout'
import { auth, useSession } from './lib/auth'
import { Login, Register, Verify } from './pages/Auth'
import { Budgets } from './pages/Budgets'
import { Categories } from './pages/Categories'
import { Dashboard } from './pages/Dashboard'
import { Insights } from './pages/Insights'
import { Transactions } from './pages/Transactions'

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

// Cargamos la sesión guardada antes de dibujar, para no mostrar el login un instante de más
auth.load().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <Routes>
          <Route path="login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="registro" element={<PublicOnly><Register /></PublicOnly>} />
          <Route path="verificar" element={<PublicOnly><Verify /></PublicOnly>} />
          <Route element={<RequireAuth><Layout /></RequireAuth>}>
            <Route index element={<Dashboard />} />
            <Route path="movimientos" element={<Transactions />} />
            <Route path="presupuestos" element={<Budgets />} />
            <Route path="categorias" element={<Categories />} />
            <Route path="insights" element={<Insights />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StrictMode>,
  )
})
