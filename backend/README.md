# Discora Backend

API NestJS modular de Discora. Esta carpeta es un proyecto pnpm independiente y su `pnpm-lock.yaml` es el lockfile fuente.

## Sincronización con Discogs

- La importación consulta la colección ordenada por fecha de incorporación descendente y guarda el cursor `date_added` solo después de completar correctamente el recorrido.
- Las sincronizaciones frecuentes vuelven a leer una ventana de solapamiento de 24 horas para cubrir entradas recientes que aparezcan con retraso.
- Cada siete días se hace una reconciliación paginada completa para recoger cambios de carpeta, valoración y notas de Discogs en copias ya importadas. La ausencia de una copia en el listado no elimina la copia local ni su historial.
- El enriquecimiento procesa hasta 12 ediciones por lote. Los metadatos del release se refrescan si faltan o tienen más de 60 días; las estadísticas de mercado tienen su propio ciclo de 30 días.
- `GET /marketplace/stats/{release_id}` aporta el precio más bajo actualmente listado y la moneda de la cuenta. Esos datos se guardan en `marketLow`, `marketValue` y `marketCurrency`. El endpoint no aporta mediana ni máximo de ventas, por lo que no se calculan ni se inventan aquí. La valoración oficial de colección continúa viniendo de `/users/{username}/collection/value`.
- La migración `DiscogsIncrementalMarketSync1710000009000` agrega únicamente cursores y marcas de actualización; no modifica ni elimina piezas existentes.
- El endpoint oficial de valoración se consulta con caché de seis horas. Un ciclo del backend toma una muestra diaria para cada cuenta conectada; `GET /discogs/me/value/history` expone snapshots para la gráfica. También se conserva una muestra si el valor cambia, con un máximo de una por hora. El historial comienza al habilitar esta función y no reconstruye valores anteriores que Discogs no entrega.
