# Puerto Morelos Vive!

Pasaporte de descuentos para turistas en la Riviera Maya.

## Stack

- **Next.js 16** (App Router, Cache Components) + TypeScript + Tailwind CSS v4
- **next-intl**: rutas `/es/...` y `/en/...` con slugs traducidos; textos en `messages/*.json`
- **GSAP** (ScrollTrigger, SplitText) + **Lenis** para animación y scroll suave
- Deploy en **Render** (`render.yaml`)

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm run start
```

Copiá `.env.example` a `.env.local` y completá las variables.

### Base de datos

En desarrollo se usa un Postgres local en Docker; en producción, Supabase.

```bash
docker run -d --name pmv-db -e POSTGRES_PASSWORD=pmv_local -e POSTGRES_DB=pmv -p 54322:5432 postgres:17-alpine
npm run db:migrate   # aplica las migraciones de ./drizzle
npm run db:seed      # ciudades, rubros, ajustes y el primer usuario del equipo
npm run db:seed-demo # comercios ficticios "(demo)" para ver el sitio en local (-- --remove los borra)
```

Para cambiar el esquema: editá `src/db/schema.ts` y corré `npm run db:generate`.

### Panel del equipo

`/admin` (solo español). El primer usuario se crea con `ADMIN_EMAIL` / `ADMIN_PASSWORD`; el resto se agrega desde Ajustes.

## Estructura

| Carpeta | Qué hay |
|---|---|
| `src/app/[locale]` | Páginas (el layout raíz vive acá) |
| `src/i18n` | Rutas, navegación y carga de mensajes |
| `src/components/motion` | Sistema de animación: preloader, cursor, scroll suave, reveals, transición de página |
| `src/components/graphics` | Sellos, emblemas y pasaporte en SVG |
| `messages` | Textos en español e inglés |
| `scripts` | Generadores de gráficos (`generate-guilloche.mjs`) |

### Animaciones declarativas

Los componentes de servidor no necesitan JS propio: alcanza con atributos que
`MotionManager` activa en cada página — `data-split`, `data-reveal`,
`data-speed`, `data-ink-reveal`, `data-count`. Todo respeta `prefers-reduced-motion`.
