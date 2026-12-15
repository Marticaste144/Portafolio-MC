# Entorno local de base de datos y Auth

Todo corre en la propia computadora con Docker, sin cuentas ni recursos remotos y sin costo.

## Requisitos
- Docker Desktop iniciado.
- Imágenes ya descargadas (los scripts **no descargan** nada): `public.ecr.aws/supabase/postgres:17.12.0.006`, y para la prueba de Auth `public.ecr.aws/supabase/gotrue:v2.199.0` y `public.ecr.aws/supabase/postgrest:v16.5`. Si faltan, el script lo avisa y se detiene. Descargarlas es una decisión manual.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run db:up` | Crea o inicia el contenedor `mc-portafolio-db-local` en `127.0.0.1:55432` |
| `npm run db:reset` | Lo recrea vacío y aplica las migraciones + `supabase/seed.sql` |
| `npm run db:test` | Reset + las 117 pruebas pgTAP de `supabase/tests` (cada archivo en una transacción que se deshace) |
| `npm run db:test:auth` | Levanta GoTrue y PostgREST junto a la base, corre 17 comprobaciones reales por HTTP y los elimina |
| `npm run db:down` | Detiene y elimina el contenedor |
| `node scripts/db/local.mjs psql` | Consola SQL |

## Garantías
- Los scripts solo tocan contenedores con la etiqueta `mc.portafolio=local-tests` y lo verifican antes de borrar. Los contenedores de otros proyectos no se tocan.
- Puertos solo en `127.0.0.1`.
- Contraseñas, secreto JWT y claves se generan al azar en cada ejecución y no se escriben en ningún archivo.
- Datos ficticios (`@ejemplo.test`, UUID reservados).

## Entorno de desarrollo persistente (Bloque 4)

Para usar la administración y el cotizador con Supabase real en la propia computadora. Es **otro** entorno, separado del de pruebas: conserva los datos entre sesiones.

| Comando | Qué hace |
| --- | --- |
| `npm run local:up` | Crea o inicia Postgres (`127.0.0.1:55442`), Auth (`55449`), API REST (`55448`) y Mailpit (correo de prueba, `http://127.0.0.1:55424`). Aplica las migraciones pendientes y escribe `.env.local` |
| `npm run local:admin` | Crea la cuenta administradora `admin@ejemplo.test` (o la reinicia) con una contraseña al azar que se muestra **una sola vez**. `-- --email otra@ejemplo.test` para otro correo; `-- --sin-permiso` crea una cuenta común. Con `MC_ADMIN_PASSWORD` (12+ caracteres) se elige la contraseña |
| `npm run dev` | Vite en `http://localhost:5199`; `/supabase/*` y `/api/solicitudes` se atienden en el mismo origen |
| `npm run local:status` | Estado de los contenedores y cantidad de administradoras |
| `npm run local:unblock` | Libera el límite de 5 solicitudes por hora por origen |
| `npm run test:local` | Pruebas de integración reales (crean y borran sus propias cuentas y solicitudes) |
| `npm run local:down` | Detiene los contenedores; los datos quedan |
| `npm run local:destroy -- --si` | Borra contenedores y datos |

Etiqueta `mc.portafolio=local-dev`. Los secretos se generan al azar y quedan en `supabase/.temp/dev-stack.json` y `.env.local`, ambos ignorados por git. Las contraseñas de las cuentas no se guardan en ningún archivo. Los correos de recuperación llegan a Mailpit, no a una casilla real.

## Pantalla de acceso en local
Sin `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (es decir, sin `npm run local:up`), `#/lab/acceso` muestra «Acceso no configurado» y no intenta conectarse a nada. Las pruebas E2E (`tests/e2e/acceso.spec.ts`) simulan las respuestas de Auth; el comportamiento real de Auth y RLS lo cubre `npm run db:test:auth`. `MC_KEEP_STACK=1` deja los contenedores de Auth en marcha para inspeccionarlos; después eliminarlos con `docker rm -f mc-portafolio-auth-local mc-portafolio-rest-local` y `docker network rm mc-portafolio-net-local`.

## Migraciones
- Formato de Supabase CLI: `supabase/migrations/AAAAMMDDhhmmss_nombre.sql` (una prueba valida el formato y el orden).
- Una migración aplicada **no se edita**: los cambios van en una nueva.
- `seed.sql` es solo para local. Nunca se aplica en producción.
