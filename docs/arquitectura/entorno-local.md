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
| `npm run db:test` | Reset + las 101 pruebas pgTAP de `supabase/tests` (cada archivo en una transacción que se deshace) |
| `npm run db:test:auth` | Levanta GoTrue y PostgREST junto a la base, corre 17 comprobaciones reales por HTTP y los elimina |
| `npm run db:down` | Detiene y elimina el contenedor |
| `node scripts/db/local.mjs psql` | Consola SQL |

## Garantías
- Los scripts solo tocan contenedores con la etiqueta `mc.portafolio=local-tests` y lo verifican antes de borrar. Los contenedores de otros proyectos no se tocan.
- Puertos solo en `127.0.0.1`.
- Contraseñas, secreto JWT y claves se generan al azar en cada ejecución y no se escriben en ningún archivo.
- Datos ficticios (`@ejemplo.test`, UUID reservados).

## Pantalla de acceso en local
Sin `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, `#/lab/acceso` muestra «Acceso no configurado» y no intenta conectarse a nada. Las pruebas E2E (`tests/e2e/acceso.spec.ts`) simulan las respuestas de Auth; el comportamiento real de Auth y RLS lo cubre `npm run db:test:auth`. `MC_KEEP_STACK=1` deja los contenedores de Auth en marcha para inspeccionarlos; después eliminarlos con `docker rm -f mc-portafolio-auth-local mc-portafolio-rest-local` y `docker network rm mc-portafolio-net-local`.

## Migraciones
- Formato de Supabase CLI: `supabase/migrations/AAAAMMDDhhmmss_nombre.sql` (una prueba valida el formato y el orden).
- Una migración aplicada **no se edita**: los cambios van en una nueva.
- `seed.sql` es solo para local. Nunca se aplica en producción.
