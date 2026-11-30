# Discora (frontend)

## Install the dependencies

```bash
pnpm install
# or: yarn/npm/bun install
```

### Start the app in development mode (HMR, error reporting, etc.)

```bash
quasar dev
```

### Format & Lint the files

```bash
pnpm run lint
# or: yarn/npm/bun run lint
```

...or just check formatting & linting:

```bash
pnpm run lint:check
# or: yarn/npm/bun run lint:check
```

### Build the app for production

```bash
quasar build
```

### Customize the configuration

See [Configuring quasar.config.js](https://v2.quasar.dev/quasar-cli-vite/quasar-config-file).

## Mi colección y estadísticas

La opción **Estadísticas** del sidebar conserva la ruta de colección y abre la vista mediante `?panel=statistics`. La valoración baja, mediana y alta se consulta al endpoint oficial de valor de colección de Discogs. La inversión se agrupa por moneda desde el resumen del backend; no se suman importes en monedas diferentes ni se convierten con tasas estimadas.

La gráfica lineal muestra los snapshots oficiales guardados por el backend. El historial comienza desde que esta función queda habilitada; no se inventan datos retroactivos. El backend toma una muestra diaria y aplica una caché de seis horas; el worker en segundo plano puede actualizar la consulta actual cuando la aplicación está abierta.
