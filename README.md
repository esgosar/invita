# INVITÁ — Lo importante es la gente

Landing page del marketplace de aventuras verificadas en Guatemala.

- El sitio está en la carpeta `web/` (HTML, CSS y JS sin compilación).
- Tipografías: Times New Normal, Relationship of mélodrame y Plus Jakarta Sans (logo).
- Para verlo local: `cd web` y `python -m http.server 8000`, luego abrir http://localhost:8000

Publicación: Cloudflare Pages, carpeta de salida `web`, sin comando de build.

## Base de datos (Cloudflare D1)

Anfitriones, experiencias, fotos y reservas se guardan en una base **Cloudflare D1**,
para que todos los visitantes vean lo mismo, los cupos bajen con cada reserva y
los anfitriones reciban las reservas en su panel.

Configuración (una sola vez):

1. En Cloudflare: **Storage & Databases → D1 → Create database** (por ejemplo `invita-db`).
2. En tu proyecto de Pages: **Settings → Bindings → Add → D1 database**,
   nombre de la variable **`DB`**, y elegí la base del paso 1.
3. Volvé a desplegar (**Deployments → Retry deployment**).
4. Entrá al panel como `admin` y tocá **Publicar datos en el servidor** para
   subir los anfitriones y experiencias de tu navegador. Desde ahí, el servidor
   es la fuente de verdad.

Las tablas se crean solas. Sin el binding `DB`, el sitio sigue funcionando en
"modo local" (los datos sólo viven en cada navegador) y el panel lo avisa.

API (`shared/invitaApi.ts`, la misma en Cloudflare y en `npm run dev`):

| Ruta | Quién | Qué hace |
|---|---|---|
| `GET /api/data` | público | anfitriones y experiencias |
| `PUT/DELETE /api/data/experiences/:id` | admin o anfitrión de la experiencia | guarda / elimina |
| `PUT/DELETE /api/data/hosts/:id` | admin | guarda / elimina |
| `POST /api/data/bootstrap` | admin | reemplaza todos los datos |
| `POST /api/reservas` | público | crea la reserva y descuenta cupos |
| `GET /api/reservas/:codigo` | quien tenga el código | estado de la reserva |
| `GET /api/reservas` | admin / anfitrión | reservas del panel |
| `PATCH /api/reservas/:codigo` | admin / anfitrión | pagada, cancelada (devuelve cupos) o pendiente |

En desarrollo (`npm run dev`) los datos se guardan en `.data/invita-dev.json`.
