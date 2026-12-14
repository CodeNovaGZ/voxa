import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'
import { auth } from './lib/auth'

// Cargamos la sesión guardada antes de dibujar, para no mostrar el login un instante de más
auth.load().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
