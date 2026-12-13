# Voxa — Panel web

Panel de administración e inteligencia financiera de Voxa. Muestra y administra los
mismos datos que registras hablando con la app móvil.

**Stack:** React 19 + TypeScript + Vite + Tailwind CSS 4 + Recharts + React Router.

## Cómo correrlo

```bash
# 1. Configura la URL de la API (solo la primera vez)
cp .env.example .env        # y pon tu ApiUrl del stack voxa-dev

# 2. Desde la raíz del monorepo
npm run dev:web             # http://localhost:5173

# Versión optimizada para publicar (carpeta dist/)
npm run build -w apps/web
```

> Si cambias `.env`, reinicia el servidor de desarrollo.

## Pantallas

| Ruta | Pantalla | Endpoints que usa |
|------|----------|-------------------|
| `/` | Dashboard: indicadores, evolución del gasto, gasto por categoría, presupuestos en riesgo e insights | `/summary`, `/insights`, `/categories` |
| `/movimientos` | Historial con búsqueda y filtros; crear, editar y eliminar | `/transactions`, `/categories` |
| `/presupuestos` | Progreso de cada presupuesto mensual; crear, editar y eliminar | `/budgets`, `/categories` |
| `/categorias` | Categorías predeterminadas y personalizadas | `/categories` |
| `/insights` | Hallazgos calculados por el backend y explicados con Bedrock | `/insights` |

El mes seleccionado se guarda en la URL (`?month=2026-11`) y filtra todas las pantallas.

## Estructura

```
src/
├── main.tsx        Punto de entrada: arranca React y define las rutas
├── index.css       Tailwind + tokens de color (modo claro y oscuro)
├── lib/            Lógica, sin nada visual
│   ├── api.ts      Cliente de la API y tipos de datos
│   ├── hooks.ts    useApi (cargar datos) y useMonth (mes de la URL)
│   └── format.ts   Formato de pesos y fechas
├── components/     Piezas reutilizables (no saben de dónde vienen los datos)
│   ├── Layout.tsx        Menú lateral + área de contenido
│   ├── ui.tsx            Botones, tarjetas, modal, selector de mes, estados
│   ├── StatTile.tsx      Indicador numérico
│   ├── SpendingChart.tsx Gráfica del gasto acumulado del mes
│   ├── CategoryBars.tsx  Barras de gasto por categoría
│   ├── BudgetMeter.tsx   Barra de progreso de un presupuesto
│   ├── InsightCard.tsx   Tarjeta de un insight
│   └── TableToggle.tsx   Alternar gráfica ↔ tabla
└── pages/          Las pantallas: piden datos con lib/ y los muestran con components/
```

## Decisiones de diseño

- **Los cálculos vienen del backend.** La web no suma ni proyecta: muestra lo que
  devuelven `/summary`, `/budgets` e `/insights`.
- **Gráficas legibles:** barras horizontales ordenadas en lugar de tortas, un solo color
  para datos de una serie, línea punteada para el presupuesto y vista de tabla en cada gráfica.
- **El estado nunca depende solo del color:** cada estado lleva ícono y texto
  (✅ En orden, ⚠️ Cerca del límite, ⛔ Superado).
- **Modo oscuro** automático según el sistema operativo (tokens en `index.css`).
- **React debe ser la misma versión exacta que en `apps/mobile`** (la que exige Expo).
  Con versiones distintas hay dos copias de React en el monorepo y la web falla con
  "Invalid hook call".
