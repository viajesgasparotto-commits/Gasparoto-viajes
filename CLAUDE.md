# Gasparotto Viajes: guía para Claude Code

Web de una agencia de turismo receptivo de Buenos Aires (público: sobre todo brasileños), con reservas, cobros, blog, panel y un vendedor por WhatsApp ("Gaspi"). El código está en `gasparotto-astro/`; los comandos se corren ahí.

**Este repositorio es público.** No guardar claves, datos de clientes, reservas, cifras de ventas ni identificadores de cuentas, ni en el código ni en documentos ni en commits.

## Cómo trabajar con el dueño
- Escribirle en español rioplatense y con palabras simples; no es programador.
- Publicar, borrar datos, cambiar ajustes de cuentas o campañas: siempre preguntar antes y esperar el sí.
- Claves, tokens, códigos de verificación y datos de pago los carga él. Nunca pedirle que los pegue en el chat.
- Decir claramente qué se probó y qué no. Si algo se rompió, contarlo.

## Tecnología
Astro (páginas fijas) + Cloudflare Pages Functions + D1 (base) + R2 (fotos) + Tailwind 4. JavaScript sin framework en el navegador. Comentarios y textos del panel en español.

## Comandos
- `npm ci` una vez (genera también CSS y versiones de archivos).
- `npm test`: lint y todas las pruebas `test:*`. `npm test -- ia pix`: solo las que contienen esos nombres. Una prueba nueva entra sola al agregarla a `package.json`.
- `npm run build`; `npm run lint`.
- `npm run deploy`: compila y publica **en producción**. Necesita la sesión de Wrangler, que está en el Codespace del dueño. Subir a `main` no publica nada. Para publicar otra rama: `npm run build && npx wrangler pages deploy dist --branch main` (sin `--branch main` queda solo como vista previa).
- Prueba local de la compra y comparación de páginas: `scripts/local/LEEME.md`.

## Mapa del código
- `functions/_middleware.js`: qué responde cada dirección, idiomas y caché.
- `functions/lib/pagina-ficha.js`: página de producto y formulario de reserva. `ficha.js`: precios, opciones, horarios, tabla por cantidad.
- `functions/lib/landing.js`: textos de las categorías que venden (tango, city tour, passeios, Colonia) en PT/ES/EN.
- `functions/lib/destinos.js`: textos de las páginas de destino (Bariloche, Mendoza, Santiago, Rio…) en PT/ES/EN. `notas.js`: qué paseos muestra cada nota del blog y qué notas enlaza cada ficha; los imperdibles de cada destino están en `SITE.reco.primeros`.
- `SITE.vistas` (`functions/lib/site.js`): tango, city tour y passeios son subcategorías de Buenos Aires, pero sus direcciones viejas (Google, portada, anuncios) siguen vivas y toman los productos de ahí. Si se reordena el catálogo en el panel, revisar esa lista.
- `functions/lib/vitrine.js` + `public/assets/vitrine.js`: tarjetas para comparar shows de tango, filtros y eventos de fecha única (dato "Data exclusiva": pasada la fecha no se listan).
- `functions/lib/versiones.js`: copias antes de cada edición o borrado del panel (10 por ficha) y papelera. `errores.js`: fallas anotadas para el panel (sin datos de clientes). `api/sistema.js`: sus rutas.
- `functions/lib/recomendar.js`: qué paseos se sugieren en la ficha y después de reservar (ciudad, tipo, ventas, visitas, compras juntas, toques, precio). Vistas y toques de cada sugerencia: tabla `reco_toques`. Ciudades cercanas y clásicos: `SITE.reco`. `public/assets/interes.js`: tarjetas de la portada y "Continue de onde parou" según lo mirado, solo con cookies aceptadas (`gv_consent.p`).
- `functions/lib/datos-sitio.js`: consultas de las páginas públicas y notas relacionadas. `feeds.js`: sitemap, RSS, catálogo de Meta. `seo.js`: datos estructurados.
- `functions/lib/api/`: API del panel y de reservas. `booking.js`: cupos. `pix.js`, `pix-manual.js`, `mpar.js`: cobros. `fx.js`: monedas.
- `functions/lib/asistente.js`, `herramientas.js`, `ai.js`, `whatsapp.js`: Gaspi.
- `functions/lib/api/avisos-app.js`: notificaciones de la app de Android escritas en el panel. La app pregunta en `/api/app` (público, sin datos de clientes) cada tanto; no hay envío inmediato. Cada aviso vive 48 horas.
- `functions/lib/mcp*.js`: conector para el blog y los productos (`mcp-canibal.js`: control de notas que compiten por la misma búsqueda; lo que más le importa al dueño en el blog).
- `public/assets/conv.js`: formulario, calendario y pago. `ficha.js`: fechas rápidas. `moneda.js`: conversión en el navegador (`fx.js` es otra cosa: animaciones, se genera).
- `public/admin/admin.js`: panel. `cron/`: aviso programado de Gaspi.
- Más detalle: `ADMIN.md`, `IA-WHATSAPP.md`, `WHITE-LABEL.md`. `ADMIN.md` conserva notas de versiones viejas; ante una duda manda el código.

## Reglas que ya costaron un error
- **Caché** (`edge.js`): todo lo guardado lleva la huella del código (`BUILD`), así una publicación no hereda datos ni páginas de la anterior. Los productos se guardan 5 minutos y las notas 10 (hasta 1 hora más se muestra la copia mientras se renueva por detrás). No guardar vencido nada que tenga precio de reserva.
- **Procesador por visita**: Cloudflare limita el tiempo por pedido; los cálculos pesados van dentro de `memoize`, no en cada visita. Si se pasa, responde 503 (pasó el 29/12: las sugerencias leían los 98 productos enteros en cada ficha). Para comparar productos usar `perfiles`, nunca todas las filas con `meta`. Tras publicar, repetir la revisión de fichas unos minutos después, con la caché ya vencida: recién publicado puede dar todo bien.
- **D1**: cuidar las filas leídas (el plan gratuito permite 5 millones por día). Consultas con índice y resultados en caché.
- **50 consultas a D1 por pedido** (plan gratuito): pasado ese número todo lo que sigue falla, también guardar la respuesta. Un `batch` cuenta como una: usar `leerJuntas`. Para la disponibilidad de varios productos, `monthStates` (3 consultas en total), nunca `monthState` en un bucle. La pasada automática atiende 2 charlas por vez. `test:solido` cuenta las consultas.
- **Gaspi conoce todo lo publicado**: sin topes que dejen productos afuera (con `LIMIT 80` se quedó sin las casas de tango). Buenos Aires, Colonia, Montevideo y lo destacado van con detalle; el resto, resumido (`enDetalle`).
- **Tarifa de niño**: `cheapestOption` la saltea; no puede quedar preelegida ni ser el "a partir de".
- **Cancelar una reserva** con Pix sin pagar: primero `syncPayment` (puede haber pagado recién) y después `cancelPix`.
- **HTML compartido**: la página guardada es la misma para todos. Nada propio del visitante (país, moneda) en el servidor; eso va en el navegador.
- **Primera pantalla**: nada de lo que se ve al entrar puede depender de que cargue el JavaScript (`data-fx="hero"` solo se desliza, con CSS). La foto principal se pide por adelantado con los mismos tamaños que el `<img>`.
- **Celular, primera pantalla de la ficha**: foto, título, precio y fechas, en ese orden (se ordena con CSS en `ficha.css`, `.gvart`). 3 de cada 4 personas no bajan del primer 20 %. Nada flotante puede tapar "Reservar" ni las fechas: el selector de moneda va en un lugar marcado con `data-fx-slot` y el aviso de cookies, por encima de la barra.
- **Versiones de archivos**: usar `asset("archivo.js")`; la versión se calcula sola. Al publicar, un visitante puede recibir el archivo viejo con la dirección nueva y queda guardado un año (pasó el 30/12: diseño a medias). Un minuto después de publicar hay que borrar de la caché de Cloudflare los `/assets/*.css` y `.js` con su `?v=` (`scripts/renovar-archivos.mjs`; lo intenta `publicar.yml`, y si la clave no tiene permiso avisa y se hace a mano). Después, comparar el tamaño de cada archivo en vivo con el del repositorio.
- **Títulos para Google**: las notas del blog van sin el nombre de la agencia (`tituloNota`), con la palabra buscada adelante y un dato que esté en la nota (precio, horario, "grátis"), en 42 a 60 letras. No prometer un precio que la nota dice que no se publica. El ícono (`icono.png`, `favicon.ico`) es solo el símbolo y cuadrado: el logo entero no se lee en chico.
- **Moneda**: los precios se cargan en reales ("R$"). "$" o "AR$" son pesos argentinos: no se cobran con Pix. La web en portugués arranca siempre en reales. Hay un solo intérprete de precios: `priceCents`.
- **Precio en español e inglés**: siempre el del panel (`textoDePrecio`). El que guarda la traducción queda viejo: hasta el 2/1/2027 Puerto Blest salía a la mitad en español.
- **Evento de fecha única** ("Data exclusiva"): pasada la fecha no se reserva, no va a Meta ni al sitemap y su ficha lleva a la categoría, aunque siga publicado.
- **Precio total o por persona**: `unitLabel` lo resuelve; no escribir "por pessoa" a mano en una tarjeta.
- **Mercado Pago y Pix**: al confirmar un pago se verifica monto y reserva contra el proveedor. No aflojar esas comprobaciones.
- **Avisos de pago**: si el proveedor no contesta al verificar (`retry`), se responde 503 para que repita el aviso; nunca "recibido". `conciliarPix` (cron) busca los Pix y los pagos de Mercado Pago cuyo aviso se perdió. Antes de cancelar, borrar o dar por vencida una reserva se pregunta a los dos medios (`yaPago`); al confirmarse uno, se anula el otro cobro.
- **Listas largas en una consulta**: D1 acepta 100 valores por consulta. Con ids elegidos por el usuario usar `id IN (SELECT value FROM json_each(?))`, no un `?` por cada uno.
- **Esquema** (`schema.js`): se revisa entero solo si cambió su huella. Una columna o tabla nueva va en ese archivo y la huella cambia sola. En Workers no compartir una promesa con consultas entre pedidos.
- **Guardar fichas**: el `PUT` acepta cambios parciales; mandar solo lo que cambia, no la fila entera del listado.
- **Mensajes de WhatsApp**: Meta puede repetir un aviso; `guardarMensaje` devuelve 0 si ya estaba.
- **App de Android** (rama `app-android`): abre la web a pantalla completa. `public/.well-known/assetlinks.json` lleva la huella de la firma; si se borra o cambia, a todos les aparece la barra con la dirección. Al subirla a Play Store hay que sumar la huella que da Google. La firma la guarda el dueño, nunca en el repositorio.
- No inventar horarios, precios ni lo que incluye un producto: sale del panel o se pregunta.
- Después de publicar, recorrer el sitemap en vivo y confirmar que todo responda 200.

## Orden de versiones
- `main` es siempre lo que está en la web. Trabajar en una rama, publicar desde ella con el sí del dueño y recién entonces pasarla a `main`.
- Antes de publicar, mirar qué hay en producción (`npx wrangler pages deployment list`): suele haber más de una sesión trabajando. Si no coincide con la base de tu rama, juntar primero.
- Mercado Pago (API de Orders) está en `claude/mercado-pago-orders`, sin publicar por pedido del dueño. `main` lo tuvo y lo sacó: al retomarlo hay que volver a aplicar 646578d (un merge solo no lo trae).
- GitHub corre `npm test` y la compilación con cada cambio (`.github/workflows/pruebas.yml`). En rojo no se publica.

## Volver atrás
Ramas `respaldo-2026-12-26` (antes de los cambios de reserva) y `publicado-2026-12-26`.
