# Herramientas para probar en la computadora

Nada de esto toca la web real: base en memoria con productos inventados y pagos simulados. Antes, `npm run build`.

- `node --no-warnings scripts/local/servidor.mjs` → http://localhost:8788. `/__c?c=AR` o `BR` simula el país; `/__pay` marca pagada la última reserva.
- `python3 scripts/local/comprar.py` (con el servidor corriendo; usa Playwright y Chrome, `CHROME=ruta` si está en otro lado): recorre la compra completa en celular y computadora con Pix y Mercado Pago, y guarda capturas.
- `python3 scripts/local/vencer.py` (igual que el anterior): pago en el último segundo, pago que entra después de vencer, liberar sin conexión y tecla Escape.
- `node --no-warnings scripts/local/foto.mjs salida.json [carpeta]`: guarda el HTML de unas 48 direcciones. Correrlo antes y después de un cambio y comparar con `python3 scripts/local/comparar.py antes.json despues.json`. Sirve para reordenar código sin cambiar lo que se ve. En la portada puede diferir el texto del botón: es un experimento al azar.
