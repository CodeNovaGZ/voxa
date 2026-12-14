import { useSyncExternalStore } from 'react'

// Tema del panel: "system" sigue al sistema; "light"/"dark" lo fijan con <html data-theme>.
// index.html lo aplica antes de pintar (sin parpadeo); aquí se cambia y se recuerda.
export type ThemeChoice = 'system' | 'light' | 'dark'

const KEY = 'voxa.theme'
const PAGE = { light: '#F5F5F9', dark: '#12142E' } // color de la barra del navegador (theme-color)
const listeners = new Set<() => void>()

function read(): ThemeChoice {
  const saved = localStorage.getItem(KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

let current = read()

export function setTheme(choice: ThemeChoice) {
  current = choice
  if (choice === 'system') {
    localStorage.removeItem(KEY)
    document.documentElement.removeAttribute('data-theme')
  } else {
    localStorage.setItem(KEY, choice)
    document.documentElement.setAttribute('data-theme', choice)
  }
  // La barra del navegador (móvil) toma el color del tema elegido
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const scheme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = PAGE[choice === 'system' ? scheme : choice]
  })
  listeners.forEach((l) => l())
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
