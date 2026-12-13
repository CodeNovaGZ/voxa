# Voxa: recursos gráficos

## Web (Vite + React)
Copia el contenido de `web/` en la carpeta `public/` y agrega en el `<head>` de `index.html`:

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#1B1F4B">
```

## Móvil (Expo)
Copia `expo/` en `assets/` y en `app.json`, dentro de `expo`:

```json
"icon": "./assets/icon.png",
"android": { "adaptiveIcon": { "foregroundImage": "./assets/adaptive-icon.png", "backgroundColor": "#1B1F4B" } },
"web": { "favicon": "./assets/favicon.png" }
```

`splash-icon.png` es para la pantalla de carga (fondo #1B1F4B).

## Mascota
Copia `mascota/` en `src/assets/`. En React web: `import rufo from './assets/mascota/rufo-alerta.svg'` y `<img src={rufo} alt="Rufo en alerta">`.

## Colores
Zorro #FF6B35 · Tinta #1B1F4B · Menta #3DDC97 · Índigo #4B3FE4
