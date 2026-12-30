# Publicar cualquier día y boletín automático los lunes: diseño corto

Fecha: 29 de diciembre de 2026 · Estado: decidido por Carlos (opción 1: el boletín se envía solo)

## Para qué

A Carlos se le pasaba publicar aunque el artículo estuviera listo, y otras veces no estaba listo a tiempo para su lunes. Además, el correo a los suscriptores dependía de que él entrara a Listmonk y lo enviara. Pidió: «cualquier día podemos subir y que los lunes se comparta por correo, el último artículo subido o los tres más recientes desde el último lunes».

## Qué cambia

- **Publicar:** un artículo se publica al unir su PR («une la N»), el día que sea. El PR lo agrega directo a `src/content/posts/` y lo quita del calendario. `blog-pendientes/` queda para los aprobados que deben esperar una fecha: la Action los publica cada día a las 6:00 si su fecha ya llegó (antes solo los lunes y solo el del día).
- **Calendario:** las fechas de `proximos.js` son orientativas. Ya no tienen que ser lunes; solo van en orden.
- **Aviso:** cada lunes, un issue avisa del próximo artículo previsto en los siete días siguientes.
- **Boletín:** cada lunes desde las 7:00 de Nicaragua, `boletin/semanal.py` envía un solo correo a «Blog OpenCivic» con los artículos de los últimos 14 días que no salieron en un boletín anterior, como mucho 3 y del más nuevo al más viejo. Si no hay ninguno, no envía nada. Ya no se crea un borrador por artículo.

## Enfoques considerados

1. **Que se envíe solo** (elegido). El usuario de API de Listmonk gana permiso para enviar campañas y para usar la lista del blog en solo lectura. Sigue sin ningún permiso `subscribers:*`: no puede ver ni exportar direcciones (comprobado contra Listmonk 6.2: 403). Riesgo aceptado: quien robara el token podría enviar un correo a la lista.
2. Que se prepare solo y Carlos lo envíe: más seguro, pero repetía el problema de olvidarse.

## Cómo

- **Dónde corre:** un cron en el VPS (`deploy/opencivic-boletin.cron`), de 13:00 a 18:00 UTC cada lunes. La llave de despliegue de GitHub tiene un comando forzado y no puede lanzar otra cosa, y GitHub no tiene token de Listmonk (decisión del spec del boletín); eso se mantiene.
- **Sin repetir:** la campaña se llama `semanal:AAAA-MM-DD`. Si ya existe, no se crea otra, y si quedó en borrador, se envía. Los artículos ya enviados se sacan de los enlaces `/blog/<slug>` de los boletines anteriores.
- **Hora:** Nicaragua no cambia de hora; se usa UTC−6 fijo, porque la imagen Alpine no trae la base de zonas horarias.
- **El script de despliegue del VPS no cambia:** sigue llamando a `borrador.py` por cada artículo, que ahora solo valida la cabecera.

## Instalación (una sola vez, en el VPS)

1. `git pull` en `/docker/hrp-dashboard`.
2. `docker compose run --rm boletin-herramientas python configurar.py --solo-envio`: actualiza los permisos y no toca los demás ajustes ni el token.
3. `cp deploy/opencivic-boletin.cron /etc/cron.d/opencivic-boletin`.

## Qué queda fuera

- Quitar la llamada a `borrador.py` del script de despliegue: es inofensiva y quitarla exigiría reinstalarlo a mano.
- Entradas del calendario cuya fecha pasó sin publicarse: siguen visibles en «Próximamente», como antes.
