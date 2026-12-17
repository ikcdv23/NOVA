# D Bamba

📚 **Documentación y aprendizaje:** [índice de NOVA](docs/README.md) · [mapa de retos de Syncro](docs/MAPA-RETOS.md).

**¿Equipo nuevo o dudas para arrancar?** Sigue [Arranque local paso a paso](docs/ARRANQUE-LOCAL.md): instalación inicial, `.env`, Docker, fotos, migraciones, administrador, arranque diario y errores habituales. Incluye equivalencias para pnpm 10.

Tienda de ropa y calzado para hombre y mujer. Next.js 16, TypeScript, PostgreSQL, Prisma y fotografías en almacenamiento S3-compatible.

**Entrega actual:** [guía del MVP de diciembre](docs/mvp/README.md). Incluye cuentas, pedidos, reservas y seguimiento en entorno de prueba. Los cobros reales siguen desactivados hasta confirmar la pasarela del banco. Las instrucciones históricas de WhatsApp no describen el nuevo checkout.

## Identidad y frontend

Marca y contacto en `src/config/store.ts`; firma compartida en `src/components/brand/`. La portada compone secciones de `src/components/home/`. `globals.css` importa los estilos por responsabilidad desde `src/styles/`.

Dirección visual: fotografía de campaña, negro/blanco y tipografía de moda urbana, con Represent como referencia. La imagen `bamba-campaign.webp` se generó para esta propuesta; el catálogo de ejemplo y los contactos pendientes deben sustituirse antes de abrir la tienda. Se conservan rutas, módulos, SQL, sesiones y carritos existentes.

## Vercel y configuración del entorno

El despliegue activo usa **Vercel + Neon**. La configuración, las variables que necesita la app, la exportación de entornos y los pasos pendientes de Amazon S3 están en [docs/VERCEL.md](docs/VERCEL.md).

Usa **npm** y `package-lock.json` en este repositorio. `vercel.json` fija `npm ci` y `npm run build` para que Vercel use el mismo flujo que local y CI.

Vercel despliega automáticamente solo `main`. Las previews están desactivadas en el proyecto; las ramas `dev`, `feature/*`, `fix/*` y `chore/*` se revisan con las comprobaciones de GitHub, sin generar despliegues automáticos.

`.env` es la configuración local. Las exportaciones de Vercel se guardan en `.vercel/development.env`, `.vercel/preview.env` y `.vercel/production.env`, fuera de la carga automática de Next.js. Los archivos reales y `.vercel/` están excluidos de Git; `.env.example` y `.env.production.example` son las plantillas públicas.

## Inicio rápido: demo sin servicios

Necesitas Node.js 22 o superior y npm. Desde la raíz:

```sh
npm ci
cp .env.example .env
npm run dev
```

En PowerShell, usa `Copy-Item .env.example .env` en lugar de `cp`. Abre http://localhost:3000. `DEMO_MODE=true` utiliza las prendas de ejemplo y deshabilita el acceso privado. El carrito y los filtros funcionan en demo. El checkout requiere la base local de pruebas. No hay credenciales de administrador predeterminadas.

```sh
npm run typecheck
npm test
npm run build
npm start
```

Se utiliza Webpack de Next para evitar restricciones de enlaces de Turbopack en algunos entornos Windows. Las fuentes y fotografías de ejemplo se incluyen localmente; las imágenes de catálogo se optimizan con Next Image.

## Modo real: PostgreSQL y S3

1. Arranca Docker Desktop y ejecuta `docker compose up -d`. Incluye PostgreSQL en 5433 y MinIO en 9000, ambos restringidos a localhost. El puerto 5433 evita conflictos con otros PostgreSQL en el puerto habitual 5432; debe coincidir con el puerto de `DATABASE_URL` en `.env`.
2. El servicio `minio` usa [Silo](https://github.com/pgsty/silo), una continuación compatible de MinIO con una versión fija; la imagen original `minio/minio` ya no está disponible. Abre su consola en http://localhost:9001, usa las credenciales locales de `.env.example` y crea el bucket **nova-images**, privado. No uses esas credenciales en producción.
3. En `.env`, cambia `DEMO_MODE=false`. Las otras variables de ejemplo conectan con estos servicios locales.
4. Ejecuta `npm run db:migrate` sobre una base nueva o ya preparada para Prisma Migrate. Para una base existente con el historial antiguo, revisa primero [la transición](docs/PEDIDOS-PRISMA-PASO-A-PASO.md#6-cómo-trabajar-en-adelante).
5. Para preparar datos de desarrollo en tu base local, ejecuta `pnpm db:seed:dev`.
6. Crea tu administrador como se explica abajo y reinicia `npm run dev`.

También puedes usar un PostgreSQL y un S3-compatible externos sin Docker. Configura sus conexiones en `.env`. El bucket debe existir antes de subir fotografías. El navegador obtiene las imágenes de S3 mediante URL firmada temporal; no necesita acceso de escritura ni credenciales.

## Datos de desarrollo

Con la base local migrada y `DEMO_MODE=false`, ejecuta `pnpm db:seed:dev`. El comando usa `DATABASE_URL` de `.env` y añade fichas identificadas con `[DEV]`. Puedes repetirlo y conservar los productos, el stock y las cuentas existentes.

- Cliente verificado en `/cuenta/acceso` con `cliente@nova.test` y contraseña `Nova-Cliente-Local-2026!`. Configura `SEED_CUSTOMER_PASSWORD` antes de la primera ejecución si prefieres otra. Para acceder, configura también Better Auth y el correo de desarrollo como indica `.env.example`.
- Configura `ADMIN_EMAIL` y `ADMIN_PASSWORD` si quieres crear un administrador para `/admin/login`.
- Ejecuta `pnpm db:seed:dev --pedidos` para añadir un pedido pagado y otro cancelado al historial de ejemplo. Estas fichas de pedido se guardan directamente en la base local y no generan cobros ni descuentos de stock.
- Para preparar la base aislada de QA `nova_qa`, sigue usando `pnpm db:seed`.

## Primer administrador

En el `.env` local, rellena temporalmente:

```dotenv
ADMIN_EMAIL=tu-correo@tu-dominio.es
ADMIN_PASSWORD=una-contrasena-larga-unica-de-al-menos-8-caracteres
```

Ejecuta `npm run admin:create` y entra en `/admin/login`. El comando admite entre 8 y 128 caracteres; se recomienda una contraseña única de al menos 14. Guarda un hash scrypt con sal aleatoria y rechaza correos existentes. Elimina `ADMIN_PASSWORD` del entorno después. No hay registro público ni recuperación por correo. Para revocar sesiones, elimina las filas de `sessions` del usuario; para recuperar acceso, crea otro administrador desde un entorno autorizado.

Flujo de inventario: crear borrador → añadir hasta cinco fotos → elegir principal → publicar. Las tallas tienen existencias independientes. Ocultar retira la prenda del catálogo; eliminar requiere confirmación. Al borrar la última foto la prenda se oculta. El checkout de prueba gestiona reservas y descuenta stock al confirmar el pago. No edites unidades de un producto con reservas activas.

## Variables de entorno

| Variable                                   | Uso                                                                                                                        |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `DEMO_MODE`                                | `true` solo para demo; `false` para PostgreSQL y administración. Nunca se activa automáticamente ante errores de conexión. |
| `DATABASE_URL`                             | Conexión PostgreSQL del servidor.                                                                                          |
| `DATABASE_CA_CERT`                         | CA PEM opcional, con saltos `\n`, para conexiones TLS que la requieran. No se desactiva la verificación del certificado.   |
| `NEXT_PUBLIC_SITE_URL`                     | URL pública para metadatos; configúrala antes de compilar.                                                                 |
| `S3_ENDPOINT`                              | Endpoint base del proveedor, sin nombre de bucket.                                                                         |
| `S3_REGION`                                | Región que indique el proveedor.                                                                                           |
| `S3_BUCKET`                                | Nombre real del bucket en la API S3.                                                                                       |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Credenciales privadas del servidor, con acceso Get/Put/Delete al bucket.                                                   |
| `S3_FORCE_PATH_STYLE`                      | `true` en MinIO; en Railway sigue el estilo indicado en sus credenciales.                                                  |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`            | Solo para el comando de alta inicial.                                                                                      |
| `PORT`                                     | Puerto de escucha; Railway lo proporciona automáticamente.                                                                 |

No añadas el prefijo `NEXT_PUBLIC_` a secretos. La sesión administrativa usa un token aleatorio, guardado como SHA-256. Las cuentas de compradores requieren además `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` y correo configurado.

`APP_URL` no se usa. Las variables adicionales `PG*`, `POSTGRES_*` y `NEON_*` que añade Neon pueden conservarse en Vercel; el acceso a datos de NOVA utiliza `DATABASE_URL`. `ADMIN_EMAIL` y `ADMIN_PASSWORD` se usan únicamente en el alta inicial, no para iniciar sesión ni como credenciales permanentes del despliegue.

## Desplegar en Railway

El proyecto está preparado; no crea recursos ni publica nada por sí mismo.

1. Sube el código y `package-lock.json` a tu repositorio, excluyendo `.env`, `.qa`, `.next` y `node_modules`.
2. Crea un proyecto Railway con un servicio PostgreSQL, un bucket y un servicio desde el repositorio de la aplicación.
3. En las variables de la aplicación establece `DEMO_MODE=false`, `DATABASE_URL=${{Postgres.DATABASE_URL}}` (adapta el nombre del servicio) y `NEXT_PUBLIC_SITE_URL` con el dominio asignado.
4. Conecta las credenciales del bucket a las variables de esta app:

   | App                    | Referencia de Railway (bucket llamado `Images`) |
   | ---------------------- | ----------------------------------------------- |
   | `S3_ENDPOINT`          | `${{Images.ENDPOINT}}`                          |
   | `S3_REGION`            | `${{Images.REGION}}`                            |
   | `S3_BUCKET`            | `${{Images.BUCKET}}`                            |
   | `S3_ACCESS_KEY_ID`     | `${{Images.ACCESS_KEY_ID}}`                     |
   | `S3_SECRET_ACCESS_KEY` | `${{Images.SECRET_ACCESS_KEY}}`                 |

   Usa `S3_FORCE_PATH_STYLE=false` para los buckets actuales con virtual-hosted URLs, o `true` si la pestaña de credenciales exige path style. No utilices el nombre visible `RAILWAY_BUCKET_NAME` como nombre S3. El bucket permanece privado. [Documentación de buckets](https://docs.railway.com/storage-buckets).

5. `railway.json` configura build `npm run build`, predeploy `npm run railway:migrate`, inicio `npm start` y healthcheck `/api/health`. Se conserva la instalación completa de dependencias de ejecución; no se requiere un volumen para Next. Las migraciones y `tsx` están disponibles en el servicio.
6. Genera el dominio, configura su URL y despliega. El predeploy necesita acceso a PostgreSQL. No incluyas el seed ni el alta de usuarios en los reinicios automáticos.
7. En una shell **dentro del servicio** (por ejemplo `railway ssh`), proporciona temporalmente `ADMIN_EMAIL` y `ADMIN_PASSWORD` y ejecuta `npx tsx scripts/create-admin.ts`. Retira la contraseña del entorno. El comando de Railway no depende de un archivo `.env`.

`railway run` desde tu ordenador no convierte la red privada de Railway en una conexión local: si ejecutas scripts fuera del servicio, necesitas la URL pública/proxy de PostgreSQL. Guía de referencia: [Next.js y PostgreSQL en Railway](https://railway.com/guides/nextjs).

## Arquitectura

```text
src/app/                 Rutas, layouts, metadatos, errores y healthcheck
src/components/          Componentes visuales, agrupados por funcionalidad
src/modules/catalog/     Lectura pública, filtros y datos demo
src/modules/cart/        Carrito local y validación de productos
src/modules/auth/        Hashes, sesiones, limitación de acceso y login
src/modules/admin/       Validación y escrituras de inventario
src/modules/media/       Subida validada, S3, principal y limpieza
src/config/store.ts      Marca, WhatsApp, correo y redes
src/lib/db.ts            Pool PostgreSQL y transacciones
db/migrations/           Esquema SQL versionado
scripts/                 Migración, seed, creación de admin y mantenimiento
tests/                   Pruebas de lógica y recorridos de navegador
```

En el trabajo en curso, `src/modules/orders/` prepara el repositorio de pedidos y `prisma/migrations/` el historial para la transición a Prisma Migrate. Consultad [Pedidos y Prisma paso a paso](docs/PEDIDOS-PRISMA-PASO-A-PASO.md) para conocer su alcance y estado.

Las páginas y layouts permanecen en `src/app/` por las convenciones de Next.js;
los componentes visuales están en `src/components/`. Cada funcionalidad se
organiza en `src/modules/` con las capas que necesita:

- `actions/`: recibe solicitudes, valida la entrada, comprueba permisos y actualiza la vista.
- `service/`: contiene las reglas y coordina operaciones y transacciones.
- `repository/`: concentra las consultas a PostgreSQL.

Las páginas de catálogo leen directamente del servicio: no necesitan una acción
para mostrar datos. El carrito vive en el navegador y consulta el catálogo antes
de calcular o crear el pedido, por lo que no tiene repositorio propio. Los repositorios de
catálogo, administración, autenticación y medios usan Prisma Client; otros
scripts siguen usando `pg`. Las migraciones actuales están en `prisma/migrations/`;
las de `db/migrations/` conservan el historial anterior. Revisad el
[procedimiento de transición](docs/PEDIDOS-PRISMA-PASO-A-PASO.md#6-cómo-trabajar-en-adelante) antes de cambiar una base existente.

El stock vive en `variants`, por prenda y talla. El precio es un entero de céntimos. El catálogo usa exclusivamente prendas publicadas; las lecturas son dinámicas y las mutaciones invalidan las rutas. El navegador guarda solo identificadores, tallas y cantidades: el servidor vuelve a comprobar publicación, tallas, precios y disponibilidad al calcular y crear el pedido. El servicio de checkout reserva unidades y el pago confirmado descuenta stock. Véase [Compra y reservas](docs/mvp/COMPRA-Y-RESERVAS.md).

El filtrado se realiza sobre el conjunto publicado en el servidor, adecuado para una boutique. Para grandes inventarios, sustituirlo por filtros SQL y paginación conservando las interfaces del módulo.

## Protección y fotografías

Todas las escrituras comprueban sesión y rol en el servidor, incluso invocadas directamente. El panel y sus lecturas privadas también requieren autenticación. La cookie es HttpOnly, SameSite=Lax, Secure en producción y caduca a las ocho horas. El servidor valida los formularios con Zod, usa parámetros SQL y limita el login a cinco intentos por cuenta en quince minutos, de forma compartida entre réplicas. Las acciones POST conservan la verificación de origen de Next. [Modelo de autenticación de Next](https://nextjs.org/docs/app/guides/authentication).

Las subidas admiten JPG/PNG/WebP estáticos de hasta 5 MB y 25 megapíxeles. Sharp inspecciona y recodifica a WebP, limita dimensiones y elimina metadatos; los nombres S3 son UUID. Un bloqueo de la prenda impide superar cinco imágenes con subidas concurrentes. Las fotos de prendas ocultas solo se firman para administradores. Una URL ya firmada puede seguir funcionando hasta su expiración de cinco minutos.

La eliminación del registro y la cola de limpieza son transaccionales. Ejecuta **Limpiar archivos pendientes** en el panel o `npm run media:cleanup` localmente (`npx tsx scripts/cleanup-media.ts` en Railway) para retirar objetos de S3. Los intentos fallidos quedan en cola para reintentar. Las subidas interrumpidas dejan un registro recuperable que se puede limpiar después de una hora. La limpieza no elimina objetos todavía referenciados. Programa el comando de mantenimiento en Railway si necesitas limpieza periódica.

## Reutilizar para otro cliente

- Cambia marca, contacto y redes en `src/config/store.ts`. El correo `.example` y el enlace general de Instagram deben sustituirse.
- Ajusta colores y tipografía en `src/styles/tokens.css`, y sustituye los textos de inicio, historia y contacto.
- Sustituye `public/images` y las prendas de `src/modules/catalog/demo.ts`, o administra contenido real con el panel. Los dos últimos ejemplos reutilizan imágenes del conjunto.
- Configura una base y un bucket distintos por cliente. No reutilices usuarios o secretos.
- Sustituye la nota demostrativa por la información real y añade los textos legales específicos del negocio antes de abrirlo al público.

Las siete imágenes de producto y la campaña de D Bamba se generaron con IA para esta propuesta. Prompts y dirección visual en `docs/DESIGN.md`.

Pruebas reproducibles en [docs/TESTING.md](docs/TESTING.md) y resultados de esta entrega en [docs/VERIFICATION.md](docs/VERIFICATION.md).

## Alcance actual

Incluido en la rama del MVP: catálogo de hombre/mujer/calzado, control de segunda mano, carrito, cuentas de compradores, reservas, pedidos, tarifas, seguimiento manual, correos con reintentos y registro de reembolsos totales.

La configuración de Stripe, los eventos y las pruebas de pedidos se describen en [Compra de NOVA](src/modules/orders/README.md).

No se incluyen integraciones mayoristas, etiquetas automáticas de transporte ni WhatsApp a compradores. El posible aviso al dueño sigue pendiente de acordar. [Lista completa de pendientes](docs/mvp/PENDIENTES.md).
