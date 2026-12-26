# Sitio de agencia de viajes (Astro + Tailwind + Motion sobre Cloudflare Pages + D1 + R2)

- **Front:** Astro (`src/`) + Tailwind v4 + Motion. `npm run build` genera `dist/`.
- **Motor dinámico:** `functions/` (Cloudflare Pages Functions: panel, API, paquetes y blog desde D1). Layout con cabecera/pie en `functions/lib/render.js`.
  - `functions/_middleware.js`: qué página responde a cada dirección, idiomas y caché.
  - `functions/lib/pagina-ficha.js`: página de un paquete o servicio, con el formulario de reserva.
  - `functions/lib/datos-sitio.js`: consultas a la base de las páginas públicas. `functions/lib/feeds.js`: sitemap, RSS y catálogo de Meta.
  - `functions/lib/api/`: una sección del panel o de la API por archivo (reservas, consultas, IA, WhatsApp…).
- **Estáticos:** `public/` (assets, `/admin/`, `_pages/`, `_headers`) se copia tal cual a `dist/`.

Primera vez: `npm install` · Probar: `npm run dev` · Revisar y correr las pruebas: `npm test` · Publicar: `npm run deploy`.
Cloudflare Pages desde Git: *Build command* `npm run build`, *Output* `dist`.

Estado de la migración y próximos pasos: `MIGRACION-ASTRO.md`.
Entregar a una agencia: `WHITE-LABEL.md`. Desplegar: `INSTRUCCIONES-DESPLIEGUE.txt`. Panel: `ADMIN.md`.
