# Endurance Enjoyers

Sitio informativo de iRacing para Endurance Enjoyers, mantenido sin login, sin perfiles y sin panel interno.

## Modelo de contenido

- Las fotos y novedades se actualizan en Cloudinary.
- Los textos se actualizan con un nuevo despliegue.
- El calendario se lee de Google Sheets y se regenera en producción cada 10 minutos (ISR).
- Los vídeos se obtienen de YouTube Data API con caché de 6 horas.
- Si una fuente de contenido no está disponible o faltan credenciales, la UI muestra estados vacíos explícitos en lugar de romperse.

## Fuentes principales

- Galería y novedades: Cloudinary
- Vídeos: YouTube Data API v3
- Calendario: Google Sheets
- Contacto: formulario público sin autenticación

## Comandos

```sh
npm run dev        # desarrollo
npm run build      # build de producción (salida para Vercel)
npm run typecheck  # comprobación de tipos de los archivos TypeScript
```

El adaptador de Vercel no permite `astro preview`; para previsualizar el build usa `vercel dev`.

## Variables de entorno

Copia `.env.example` a `.env` y rellena las credenciales necesarias. Todas son opcionales para levantar el proyecto: sin ellas las secciones muestran sus estados vacíos.

## Estructura

- `src/pages/index.astro` compone el recorrido principal.
- `src/pages/calendario.astro` es la página del calendario completo con filtros.
- `src/components/*` contiene secciones y bloques reutilizables.
- `src/libs/*` centraliza el acceso a datos (Google Sheets, YouTube, Cloudinary).
- `src/pages/api/*` expone las fuentes de contenido públicas y el envío del formulario.
- `src/styles/global.css` contiene el sistema de diseño (tokens, tipografía y componentes base).
