# Discora Frontend

## Arquitectura

El frontend se organiza por módulos funcionales y capas transversales:

```text
frontend/
├── public/
├── Docs/
├── scripts/
├── src/
│   ├── App.vue
│   ├── boot/
│   ├── config/
│   ├── css/app/
│   ├── i18n/
│   ├── modules/
│   ├── router/
│   ├── services/
│   ├── store/
│   ├── utils/
│   └── composables/
├── package.json
├── quasar.config.js
├── tsconfig.json
└── eslint.config.js
```

## Módulos de Discora

```text
src/modules/
├── auth/       # Login OAuth y sesión
├── core/       # Layout, navegación y elementos globales
├── error/      # Errores y estados vacíos
├── home/       # Dashboard y colección física
├── map/        # Ubicaciones futuras
├── shared/     # Componentes reutilizables
└── temp/       # Prototipos temporales
```

Cada funcionalidad debe mantener cerca su componente, estilos, interfaces, traducciones, pruebas y rutas. Las llamadas HTTP viven en `src/services/Api`, la sesión en Pinia y la lógica reutilizable en `src/composables`.

## Controllers

Las páginas y componentes complejos separan la lógica de presentación en un controller composable:

```text
Feature/
├── FeatureComponent.vue
├── FeatureController.ts
├── FeatureStyle.scss
├── Interfaces/
├── i18n/
└── __tests__/
```

El controller recibe refs cuando necesita dimensiones o estado externo, crea `ref`, `reactive` y `computed`, conecta stores con `storeToRefs` cuando corresponda y devuelve el contrato agrupado como `Reactive Properties`, `Getters (Computed)` y `Methods`. El componente solo define props, invoca el controller y consume ese contrato en template.

La convención de nombres es obligatoria: cada feature debe vivir en su propia carpeta y usar los sufijos `Component`, `Controller` y `Style`. Por ejemplo:

```text
EditStop/
├── EditStopComponent.vue
├── EditStopController.ts
└── EditStopStyle.scss
```

## Regla de limpieza por funcionalidad

No se deben mantener archivos funcionales duplicados fuera de la carpeta de su feature. Una funcionalidad como `Collection` debe tener únicamente:

```text
src/modules/home/Collection/
├── CollectionComponent.vue
├── CollectionController.ts
└── CollectionStyle.scss
```

El router debe importar `CollectionComponent.vue`. El componente debe importar su propio `CollectionController.ts` y `CollectionStyle.scss`. Los archivos temporales, aliases de transición o componentes antiguos deben eliminarse una vez completada la migración.

## Reglas

- `App.vue` solo compone la aplicación y monta el router.
- No llamar Axios directamente desde componentes de dominio.
- No mezclar datos globales de Discogs con datos personales de `CollectionItem`.
- Los secretos OAuth solo viven en el backend.
- Los componentes compartidos no deben importar componentes de módulos concretos.
- Los estilos globales van en `src/css/app`; los estilos específicos junto a su módulo.

### Errores y notificaciones de API

Los errores de API deben comunicarse mediante `QNotify` de Quasar, con un mensaje accionable y localizado. No mostrar únicamente un `500`, `Internal Server Error` o un mensaje genérico cuando el backend entregue el detalle.

Para Discogs, tratar especialmente `429` como límite de solicitudes: informar que Discogs está limitando temporalmente las peticiones y recomendar esperar antes de reintentar. Los errores de red, autenticación, permisos y validación deben tener mensajes distintos. Las notificaciones de éxito deben confirmar la operación y no ocultar errores en logs silenciosos.

### Grading y textos de condición

Los códigos de condición de Discogs (`M`, `NM`, `VG+`, `VG`, `G+`, `G`, `F`, `P`) se mantienen sin alteración en la base de datos y en la sincronización con Discogs. Son códigos técnicos de interoperabilidad y no deben reemplazarse en persistencia.

La interfaz de Discora debe traducirlos a textos propios en español mediante una capa de presentación centralizada. Los componentes no deben mostrar códigos técnicos directamente; deben mostrar etiquetas como `Nuevo / perfecto`, `Como nuevo`, `Muy buen estado`, `Buen estado`, `Estado aceptable`, `Estado regular`, `Mal estado` y `Muy mal estado`. Esta traducción aplica por separado al medio, portada y demás componentes físicos.

## Creación y toolchain oficial del frontend

El frontend debe crearse desde cero con la CLI oficial de Quasar y Vite usando pnpm:

```bash
pnpm add -g @quasar/cli@latest
pnpm create quasar@latest frontend
```

En el asistente se deben seleccionar TypeScript, Pinia, Sass y el flujo de aplicación Quasar CLI. El proyecto resultante debe usar `quasar.config.ts`, `@quasar/app-vite` y Vite; no se debe reemplazar por Vue CLI, Webpack ni una configuración manual heredada.

La instalación actual fue generada con Quasar `2.36.0`, `@quasar/app-vite` `3.10.4` y pnpm `12.23.0`. Para actualizar, se vuelve a ejecutar la CLI oficial y se verifica `pnpm run build` antes de migrar los módulos de Discora.

## Especificación integral del producto

Discora es una plataforma multiplataforma para administrar colecciones de música física. Debe servir tanto para colecciones pequeñas como para archivos de más de 10.000 piezas y debe funcionar en escritorio, tablet, móvil, Android, iOS y PWA reutilizando el código común.

### Principio de dominio

**Discogs describe la edición; Discora administra la copia física del coleccionista.**

Mantener siempre separadas estas entidades:

- `Artist`: artista, banda o participante musical.
- `Master`: obra o agrupación general de ediciones relacionadas.
- `Release`: edición específica publicada y compartible entre usuarios.
- `CollectionItem`: copia física propiedad exclusiva de un usuario.

Un usuario puede tener varias copias del mismo `Release`. Nunca usar `usuario + release` como restricción única. No mezclar metadatos globales de Discogs con datos personales de la copia: condición, fotos, notas, ubicación, compra, valoración, conservación e historial pertenecen a `CollectionItem`.

Formatos mínimos: CD, Vinyl, Cassette, SACD, DVD-Audio, Blu-ray Audio, MiniDisc, VHS, DVD musical, Blu-ray musical, Box Sets y otros formatos físicos.

### Stack obligatorio

- Frontend: Vue 3, Quasar, TypeScript, Composition API, Vite, Pinia para estado global, TanStack Query para datos remotos, Vue Router, Vue I18n, Capacitor y PWA.
- Backend: NestJS, TypeScript, TypeORM, PostgreSQL 18, Node.js LTS, REST, Swagger/OpenAPI, Class Validator y Class Transformer.
- Desarrollo: Docker Compose para PostgreSQL y almacenamiento local únicamente en desarrollo.
- Producción: backend contenerizado, PostgreSQL administrado, Object Storage, HTTPS, backups, monitoreo y secretos gestionados.
- No crear recursos cloud de pago sin autorización. Mantener independencia del proveedor; Google Cloud (Cloud Run, Cloud SQL, Cloud Storage y Secret Manager) es solo una opción evaluable.

### Autenticación e integraciones

Discora tiene identidad propia con UUID interno. Discogs es inicialmente un proveedor conectado, no la identidad completa del sistema. Diseñar proveedores extensibles para Discogs, Spotify, Apple Music, MusicBrainz, Google y Apple.

Discogs usa OAuth 1.0a. Los secretos y tokens viven exclusivamente en backend, nunca en código cliente, logs, respuestas innecesarias ni Git. No asumir que Discogs entrega correo electrónico. No reemplazar OAuth real por mocks.

El onboarding debe permitir conectar Discogs, elegir idioma, moneda, formatos y privacidad, importar colección y wishlist, y omitir pasos no indispensables. Debe existir un camino para usuarios sin cuenta Discogs.

### Importación y sincronización

Implementar primero importación Discogs unidireccional, idempotente, progresiva y con límites de API respetados. Mostrar progreso, última sincronización, historial, creadas, actualizadas, errores y reintentos. Conservar el `instance_id` de Discogs cuando exista.

Para sincronizar las copias de un release concreto se debe usar el endpoint oficial de User Collection `GET /users/{username}/collection/releases/{release_id}`. El listado paginado de carpetas se reserva para la importación masiva y debe traer primero los datos básicos y la miniatura disponible, sin consultar el detalle completo de cada release. Los precios, matrix/runout, mastering, planta y demás metadatos enriquecidos se cargan bajo demanda o en una sincronización detallada, respetando límites de API. La sincronización detallada debe conservar `instance_id`, actualizar carpeta, rating y notas de Discogs, y crear copias faltantes sin sobrescribir datos personales de Discora.

Diferenciar datos de Discogs, datos manuales y datos propios de Discora. La importación nunca debe sobrescribir fotos, valoraciones, notas, ubicaciones ni información personal. La sincronización bidireccional solo se implementa después de estabilizar la importación y debe ser configurable, con conflictos visibles para el usuario.

### Organización y UX

La navegación principal se deriva dinámicamente como `Artista → Formato → Ediciones y copias`, sin carpetas artificiales para formatos. Soportar grilla, lista, tabla avanzada, tarjetas, vistas por artista, formato, master, país, ubicación y cronología, con filtros, ordenamiento y preferencias por usuario.

La experiencia debe comunicar exclusividad, cultura musical, orden y calidad. Usar portadas como protagonistas, modo oscuro y claro, tema automático, responsive real, skeletons, estados vacíos, buen contraste, iconografía coherente y animaciones discretas. Personalizar Quasar mediante el sistema visual de Discora; no dejar una apariencia administrativa genérica.

En escritorio usar sidebar, dashboard, grillas, tablas y paneles de detalle. En móvil priorizar navegación inferior, acciones rápidas, cámara, bottom sheets, escaneo y modo compra.

Secciones previstas: Inicio, Colección, Explorar, Buscar, Agregar pieza, Wishlist, Modo compra, Pedidos, Objetivos, Inventario, Ubicaciones, Historial de escucha, Estadísticas, Finanzas, Conservación, Comunidad, Notificaciones, Perfil y Configuración. No saturar la navegación: las funciones secundarias pueden quedar agrupadas.

### Funcionalidades de colección

Toda pieza debe poder identificarse por artista/título, catálogo, código de barras, Release ID, enlace Discogs, cámara, QR, matrix/runout, importación o creación manual. El flujo debe permitir identificar, confirmar edición, revisar duplicados, registrar datos mínimos y completar detalles después.

Detectar y distinguir mismo álbum, misma edición, edición diferente y copia duplicada. Si ya existen copias, mostrar cuántas y permitir comparar, registrar otra, marcar para venta/intercambio o cancelar.

La ficha de copia debe contemplar resumen, estado físico, fotos, compra, valoración, ubicación, contenido, conservación, escuchas, documentos e historial. Soportar grading Mint, NM, VG+, VG, G+, G, Fair, Poor, no aplica y sin clasificar, separado para medio, portada, booklet, caja, OBI e inserts; registrar defectos y fotos.

Registrar sellado, abierto, resellado o desconocido, componentes presentes/faltantes/dañados/reemplazados/desconocidos/no aplican, fotografías privadas por defecto, miniaturas, documentos privados, compra con costos totales y moneda original, pedidos, envíos, reclamaciones, vendedores, presupuestos, valoraciones e historial de valor.

No presentar estimaciones como ganancias garantizadas. No recalcular silenciosamente costos históricos con tasas actuales. Mantener historial de cambios y distinguir valor estimado de beneficio realizado.

### Calidad, privacidad y evolución

- No eliminar funcionalidades existentes al refactorizar.
- No exponer secretos en frontend ni subirlos a Git; usar `.env.example` sin valores reales.
- Validar archivos, tamaños, permisos y acceso a fotos/documentos.
- Aplicar paginación, índices y consultas eficientes para colecciones grandes.
- Agregar pruebas unitarias, integración y E2E para autenticación, OAuth, importación idempotente, duplicados y permisos.
- Documentar decisiones y cambios en `Docs/`.
- Mantener compatibilidad con accesibilidad, teclado, lectores de pantalla, localización, zona horaria y moneda.
- No enviar mensajes externos ni generar infraestructura con costo sin autorización explícita.

La especificación completa entregada por el usuario es la fuente funcional de producto. Ante una decisión de implementación, respetar primero estas reglas de dominio, seguridad, privacidad, modularidad y separación entre catálogo y copia física.

## Ejecución continua

Cuando el usuario solicite continuar, completar o implementar un conjunto de funcionalidades, trabajar de forma continua sobre todo el alcance solicitado. No dividir artificialmente el trabajo en bloques conversacionales ni detenerse para pedir confirmación entre avances. Mantener comunicación breve durante el trabajo, pero continuar implementando, validando y corrigiendo hasta completar el alcance o encontrar un bloqueo técnico real. Solo detenerse para solicitar una decisión cuando exista una acción externa irreversible, un costo no autorizado, credenciales faltantes o una ambigüedad que cambie materialmente el resultado.
