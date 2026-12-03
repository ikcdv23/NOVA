# Arrancar NOVA en un equipo nuevo

[← Proyecto](../README.md) · [Documentación](README.md)

Esta guía prepara una tienda local con panel de administración y fotografías. Sigue los pasos en orden y detente si uno falla. No necesitas desplegar la web para usarla en tu ordenador.

Los comandos principales usan **npm**, como el flujo de Vercel y CI del repositorio. Si ya trabajas con **pnpm 10**, usa las equivalencias del final y conserva ese gestor en tu carpeta.

## 1. Preparar el equipo y abrir la rama

Instala Git, Node.js **24 LTS** y Docker Desktop. Abre Docker Desktop y espera a que el motor esté funcionando. En Windows, usa sus contenedores Linux.

En una terminal, clona la rama de esta entrega:

```sh
git clone --branch feature/mvp-d-bamba https://github.com/ikcdv23/NOVA.git NOVA
cd NOVA
git branch --show-current
node --version
docker compose version
```

La rama debe ser `feature/mvp-d-bamba`. Si ya tienes la carpeta, abre una terminal dentro de ella y comprueba la rama antes de continuar. `package.json` y `docker-compose.yml` deben estar en esa carpeta.

Un clon descarga el código. Los administradores, las prendas y las fotos de otro ordenador no se copian: esta instalación empieza con sus propios datos locales.

## 2. Crear la configuración local

Solo la primera vez, copia la plantilla a `.env`.

En PowerShell:

```powershell
Copy-Item .env.example .env
```

En Git Bash, macOS o Linux:

```sh
cp .env.example .env
```

Edita `.env` y cambia `DEMO_MODE` a `false`. Conserva estos valores de la plantilla:

```dotenv
DEMO_MODE=false
DATABASE_URL=postgresql://nova:nova_local@127.0.0.1:5433/nova
NEXT_PUBLIC_SITE_URL=http://localhost:3000
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=nova-images
S3_ACCESS_KEY_ID=nova_local
S3_SECRET_ACCESS_KEY=nova_local_password
S3_FORCE_PATH_STYLE=true
```

Estos valores corresponden a los contenedores locales del proyecto. No copies una conexión de Neon, Railway o producción para seguir esta guía. `.env` está excluido de Git.

### ¿`.env` o `.env.local`?

Para este recorrido utiliza **solo `.env`**. No necesitas crear `.env.local`.

- La web carga los archivos de Next.js: una variable de `.env.local` tiene prioridad sobre la misma variable de `.env`.
- Prisma CLI carga `.env` mediante `prisma.config.ts`.
- `admin:create`, `db:seed` y `media:cleanup` cargan explícitamente `.env`.
- Las variables exportadas en la terminal tienen prioridad sobre esos archivos. Si antes configuraste una conexión distinta en esa terminal, elimínala o abre una terminal nueva sin esa configuración.

Si reutilizas una carpeta con `.env.local`, revisa sus valores antes de continuar: puede hacer que la web use una base diferente a los comandos. Después de cambiar el entorno, detén la web con `Ctrl+C` y vuelve a arrancarla.

## 3. Instalar las dependencias

```sh
npm ci
```

Este comando instala las versiones de `package-lock.json` y genera Prisma Client automáticamente. Debe terminar correctamente antes de seguir; todavía no necesita que la base esté encendida.

## 4. Arrancar la base y el almacenamiento de fotos

```sh
docker compose up -d
docker compose ps
docker compose exec -T postgres pg_isready -U nova -d nova
```

Debes ver `postgres` y `minio` en ejecución; PostgreSQL debe responder `accepting connections`. Si aún está arrancando, espera unos segundos y repite la última comprobación.

| Servicio | Dirección | Para qué sirve |
| --- | --- | --- |
| PostgreSQL | `127.0.0.1:5433` | Usuarios, prendas, pedidos y demás datos |
| Almacenamiento S3 | `http://localhost:9000` | Subir y leer fotografías |
| Consola del almacenamiento | `http://localhost:9001` | Crear y consultar el bucket |

El servicio conserva el nombre `minio`, pero usa una versión fija de [Silo](https://github.com/pgsty/silo), una continuación compatible. La antigua imagen `minio/minio:latest` ya no está disponible.

## 5. Crear el bucket de fotografías, una sola vez

Abre <http://localhost:9001> e inicia sesión con estas credenciales **locales**:

- Usuario: `nova_local`.
- Contraseña: `nova_local_password`.

En **Buckets**, crea un bucket llamado exactamente **`nova-images`**. Déjalo privado. Si ya existe, no necesitas crearlo otra vez.

Arrancar el contenedor no crea este bucket automáticamente. Sin él, la subida de fotografías falla.

## 6. Aplicar las migraciones

```sh
npm exec -- prisma migrate status
npm run db:migrate
```

El primer comando consulta el estado y puede terminar con código de error si hay migraciones pendientes: en una base nueva es esperable. Comprueba que muestra `127.0.0.1:5433`; después, el segundo aplica las migraciones incluidas en la rama. El resultado debe indicar que se aplicaron correctamente o que no quedan pendientes.

Este paso es para una base local nueva o ya gestionada por Prisma Migrate. Si aparece un error de historial o la base ya existía con el sistema antiguo, consulta [la transición](PEDIDOS-PRISMA-PASO-A-PASO.md#6-cómo-trabajar-en-adelante) antes de continuar.

`migrate deploy` aplica cambios a la base configurada; no publica la web. `prisma generate` genera el cliente del código; no crea las tablas. No necesitas borrar la base ni usar `reset` como parte del arranque.

## 7. Crear tu administrador, una sola vez

En `.env`, rellena temporalmente tu correo y una contraseña propia de **8 a 128 caracteres**:

```dotenv
ADMIN_EMAIL=tu-correo@tu-dominio.es
ADMIN_PASSWORD=sustituye-esto-por-tu-propia-contrasena
```

Ejecuta:

```sh
npm run admin:create
```

Debes ver `Administrator created`. Después elimina el valor de `ADMIN_PASSWORD` de `.env`; usa la contraseña que acabas de elegir para entrar.

Si aparece `This email already exists. No password was changed`, ese correo ya existe en esta base. El comando **no cambia su contraseña**. Reutiliza el acceso existente; si no conoces la contraseña, puedes crear otro administrador con un correo distinto. Cambiar `.env` no cambia las contraseñas de usuarios existentes.

## 8. Abrir la tienda y comprobar el recorrido

```sh
npm run dev
```

Deja esa terminal abierta y entra en <http://localhost:3000/admin/login>. Accede con el administrador del paso anterior.

1. Crea una prenda como borrador, con al menos una talla.
2. Añade una foto JPG, PNG o WebP de hasta 5 MB y guarda.
3. Comprueba que puedes editarla y ver su fotografía.
4. Publícala y comprueba que aparece en el catálogo.

Una base nueva tiene el catálogo vacío. Si prefieres comenzar con ejemplos, ejecuta `npm run db:seed` una vez; es opcional y no crea tu administrador.

Para probar cuentas de compradores, correos y compras simuladas, sigue el apartado opcional del final. El administrador funciona independientemente de Better Auth.

## Al volver mañana

Abre Docker Desktop y, desde la carpeta del proyecto, ejecuta:

```sh
docker compose up -d
npm run dev
```

No repitas la copia de `.env`, el alta de administrador ni la creación del bucket. Para parar la web, pulsa `Ctrl+C`; para parar los servicios, usa `docker compose stop`. Los datos permanecen en los volúmenes de Docker. En otro equipo se crean volúmenes distintos; compartir datos requiere una copia y restauración aparte.

## Después de actualizar o cambiar de rama

Detén la web y comprueba con `git status` que no quedan conflictos ni cambios que debas conservar. Después de completar la actualización o el cambio de rama:

```sh
npm ci
docker compose up -d
npm exec -- prisma migrate status
npm run db:migrate
npm run dev
```

Continúa solo si cada paso termina correctamente, salvo el aviso esperado de migraciones pendientes en `migrate status`. Las ramas pueden necesitar esquemas distintos: que Git cambie el código no revierte la base de datos. Para probar ramas incompatibles, utiliza bases separadas.

## Si aparece un error

| Mensaje o síntoma | Qué significa y qué hacer |
| --- | --- |
| `already used by worktree` | Esa rama está abierta en otra carpeta. Abre la ruta que muestra Git para trabajar allí. |
| `<<<<<<<`, `=======` o `>>>>>>>` en un archivo | Hay un conflicto de Git. Resuelve qué contenido conservar antes de instalar o arrancar; después marca la resolución con `git add ruta-del-archivo`. |
| Error al cargar `prisma.config.ts` | Revisa ese archivo, especialmente los marcadores de conflicto. Prisma no puede comprobar la base hasta cargar su configuración. |
| `Can't resolve 'better-auth'` | La instalación de dependencias debe completarse en esta rama. Detén la web, instala y vuelve a arrancarla. |
| `Can't reach database server` / `P1001` | Comprueba Docker Desktop, `docker compose ps` y que `DATABASE_URL` apunta a `127.0.0.1:5433`. |
| `pull access denied for minio/minio` | Tu copia aún usa la imagen antigua. Actualiza el proyecto y comprueba que `docker-compose.yml` usa `pgsty/silo`; repetir `docker login` no recupera la imagen retirada. |
| `This email already exists` | El administrador ya existe. El comando de alta no restablece su contraseña. |
| `admin:create` no encontrado al usar `exec` | Es un script del proyecto: usa `npm run admin:create` o `pnpm run admin:create`. |
| `Demasiados intentos` | El acceso se ha bloqueado temporalmente. Espera los 15 minutos indicados antes de reintentar. |
| Aviso de hidratación con `data-immersive-translate...` | Prueba desactivar la extensión de traducción para localhost y recarga. |
| Guardar con fotos falla con un mensaje genérico | Comprueba que `minio` está encendido, que existe el bucket y que las variables S3 coinciden. El mensaje genérico por sí solo no identifica la causa. |

Para pedir ayuda, indica qué acción hiciste, el mensaje completo y la salida de la terminal de `dev` en ese momento. Comparte las direcciones sin contraseñas ni claves.

## Opcional: compradores y compra simulada

En el mismo `.env` puedes configurar pruebas locales:

```dotenv
BETTER_AUTH_URL=http://localhost:3000
EMAIL_MODE=test
PAYMENT_MODE=simulation
```

Genera un secreto con este comando y pega **su resultado** como valor de `BETTER_AUTH_SECRET` en `.env`:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Reinicia `dev`. Los correos de prueba se guardan en `.qa/mailbox.jsonl`; no llegan a una bandeja real. La simulación no cobra y solo funciona en desarrollo. Para completar una compra también necesitas una prenda publicada con stock y una tarifa de envío aprobada; consulta [Compra y reservas](mvp/COMPRA-Y-RESERVAS.md).

## Equivalencias si usas pnpm 10

Utiliza una sola columna durante el recorrido. Con pnpm, la instalación debe respetar `pnpm-lock.yaml`; no cambies de gestor en una instalación existente sin preparar el cambio.

| npm, usado en los pasos anteriores | pnpm 10 |
| --- | --- |
| `npm ci` | `pnpm install --frozen-lockfile` |
| `npm exec -- prisma migrate status` | `pnpm exec prisma migrate status` |
| `npm run db:migrate` | `pnpm run db:migrate` |
| `npm run prisma:generate` | `pnpm run prisma:generate` |
| `npm run admin:create` | `pnpm run admin:create` |
| `npm run db:seed` | `pnpm run db:seed` |
| `npm run dev` | `pnpm run dev` |

## Referencias

- [Variables de entorno de Next.js](https://nextjs.org/docs/app/guides/environment-variables#environment-variable-load-order).
- [Migraciones de Prisma 7](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production).
- [Docker Compose: arrancar servicios](https://docs.docker.com/reference/cli/docker/compose/up/).
- [Instalación de dependencias con pnpm](https://pnpm.io/cli/install).
- [Silo: arranque y compatibilidad](https://github.com/pgsty/silo).
