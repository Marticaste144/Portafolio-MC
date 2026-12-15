# Seguridad

Políticas: [20261215000800_seguridad_rls.sql](../../supabase/migrations/20261215000800_seguridad_rls.sql). Pruebas: [supabase/tests](../../supabase/tests), [scripts/db/auth-integration.mjs](../../scripts/db/auth-integration.mjs), [tests/e2e/acceso.spec.ts](../../tests/e2e/acceso.spec.ts), [tests/security](../../tests/security).

## 1. Roles

| Rol | Quién | Cómo se obtiene |
| --- | --- | --- |
| `anon` | Cualquier visitante | Clave pública del navegador, sin sesión |
| `authenticated` (no administradora) | Una cuenta de Auth que no está en `admin_users` o está inactiva | Inicio de sesión. **No existe registro público**: solo podría pasar si se crea una cuenta a mano por error |
| `authenticated` + `private.is_admin()` | Martina (rol `owner`) | Cuenta creada a mano + fila activa en `admin_users` |
| `service_role` | Solo funciones del servidor | Clave de servicio en variables de Vercel. Nunca en el navegador |

## 2. Matriz de permisos

L = leer · C = crear · M = modificar · B = borrar · — = sin acceso · RPC = solo por función

| Tabla / grupo | anon | authenticated sin permiso | administradora | service_role |
| --- | --- | --- | --- | --- |
| `portfolio_projects`, `services_offered` | L publicados | L publicados | LCMB | todo |
| `portfolio_images` | L aprobadas de proyectos publicados | ídem | LCMB | todo |
| `tech_groups`, `technologies` | L verificadas | ídem | LCMB | todo |
| `professional_profile` | L | L | LM | todo |
| `admin_users` | — | L su fila | L todas; M solo `display_name` | alta, rol |
| `admin_preferences` | — | — (sin fila) | LCM la propia | todo |
| `app_settings` | — | — | LM | todo |
| `leads` | — (ingreso por RPC desde el servidor) | — | LCM; B = anonimizar con `erase_lead` | RPC `submit_quote_request` |
| `lead_notes`, `clients`, `client_contacts`, `client_projects`, `contracted_services`, `project_tasks`, `project_deliveries`, `documents` | — | — | LCMB (con restricciones de integridad) | todo |
| `quote_*`, `quotes` | — | — | LCMB; versiones enviadas congeladas | todo |
| `billing_agreements`, `charges`, `payment_methods`, `payment_reminders`, `communications` | — | — | LCMB | todo |
| `payments` | — | — | LC; M solo para anular con motivo; sin B | todo menos B |
| `providers`, `infra_services`, `finance_categories`, `subscriptions`, `finance_movements`, `currency_conversions` | — | — | LCMB | todo |
| `audit_log`, `lead_status_history` | — | — | L | escribe el trigger |
| `intake_attempts` | — | — | — | solo por la RPC |
| Vistas (`quote_version_totals`, `charge_balances`, `finance_monthly_totals`, `infra_upcoming_renewals`) | — | — (0 filas: `security_invoker`) | L | L |
| Storage `portafolio` (preparado) | L | L | LCMB | todo |
| Storage `privado` (preparado) | — | — | LCMB | todo |

## 3. Cómo se aplica

- **Defensa en dos capas**: `revoke all` sobre todo + `grant` explícito por tabla **y** RLS activada en todas las tablas de `public` (una prueba falla si alguna queda sin RLS). La prueba de mutación lo demostró: con RLS desactivada en `leads`, anon igual quedó bloqueado por los permisos, y las pruebas de acceso detectaron el cambio.
- `private.is_admin()`: `security definer`, `search_path = ''`, consulta `admin_users` por `auth.uid()` y `active`. Se llama como `(select private.is_admin())` para que Postgres la evalúe una vez por consulta.
- El esquema `private` no se expone por la API; las funciones `security definer` no se pueden ejecutar desde `public` salvo las dos previstas (`submit_quote_request` solo para `service_role`; `erase_lead` para authenticated, y verifica `is_admin` adentro).
- Reglas de negocio con códigos propios: `MC010` (versión enviada), `MC020` (moneda), `MC021` (pago inmutable), `MC022` (categoría o pago inconsistente).

## 4. Autenticación

| Control | Implementación | Verificado |
| --- | --- | --- |
| Sin registro público | `GOTRUE_DISABLE_SIGNUP=true` (en producción: Auth → desactivar registros); la pantalla no tiene enlace | Integración: el alta pública devuelve error |
| Contraseñas | Hash bcrypt de Auth; mínimo 12 caracteres (cliente y servidor) | Integración: el hash empieza con `$2` |
| Sin enumeración | Mismo mensaje para correo inexistente y contraseña errónea; recuperación responde siempre igual | Integración + E2E |
| Fuerza bruta | Servidor: límites de Auth (configurables en el panel). Cliente: espera progresiva tras 3 fallos (2 s, 4 s, … hasta 60 s) | Unitarias + E2E |
| Sesión | JWT de 1 h, renovación automática, rotación de refresh tokens, reutilización detectada → revoca la familia | Integración contra GoTrue real |
| Cierre de sesión | Revoca el refresh token en el servidor y borra `sessionStorage` | Integración: el refresh posterior falla |
| Ruta protegida | `#/lab/privado` sin sesión → `#/lab/acceso?volver=privado`; con sesión sin permiso → «Sin acceso» | E2E |
| Redirecciones | `safeRedirect` solo acepta vistas de una lista cerrada (evita redirecciones abiertas) | Unitarias |
| JWT falsificado o vencido | Rechazado por la API (401) | Integración |
| MFA | **Evaluado, pendiente de decisión.** TOTP gratuito en Supabase; columna `mfa_required` lista; exigir `aal2` en `is_admin()` es una línea, pero hay que enrolar el factor primero | — |

**CSRF:** la sesión viaja como `Authorization: Bearer`, nunca en cookies (`credentials: "omit"`), así que no hay superficie CSRF. **XSS:** React escapa todo; no hay `dangerouslySetInnerHTML`; la CSP sin `unsafe-inline` bloquea scripts inyectados. El riesgo residual de guardar el token en `sessionStorage` se acota con esa CSP y con la vida corta del JWT.

## 5. Ingreso de solicitudes (Bloque 4: conectado en local)

Navegador → `POST /api/solicitudes` → validación del servidor (método, Origin, 16 KB, esquema estricto, campo trampa, Turnstile opcional) → hash `sha256(INTAKE_ORIGIN_SALT:ip)` → `submit_quote_request(payload, origin_hash)` con la clave de servicio. Detalle completo en [cotizador.md](cotizador.md).

Lo que hace la base (verificado con 43 pruebas):
- Idempotencia por `submissionKey` y descarte de duplicados de contenido en 10 minutos.
- Valida tipos, largos, catálogo de soluciones, rubros y funcionalidades, canal y formato de contacto, consentimiento.
- Límite por origen (`intake_max_per_window` en `intake_window_minutes`, configurable) y registro de cada intento, también los rechazados.
- No guarda IP ni datos del navegador: solo el hash, que se purga a las 24 h.
- Respuestas genéricas (`invalid`, `rate_limited`, `consent_required`) sin detalles internos.
- Solo acepta como referencia un proyecto publicado.

## 6. Encabezados (vercel.json)

| Encabezado | Valor |
| --- | --- |
| Content-Security-Policy | `default-src 'self'`; `script-src 'self' 'sha256-…'` (solo el script de tema); estilos propios + Google Fonts; `connect-src 'self' https://*.supabase.co`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'` |
| Strict-Transport-Security | 2 años, subdominios |
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `DENY` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | cámara, micrófono, geolocalización, pagos, USB desactivados |
| Cross-Origin-Opener-Policy | `same-origin` |

Una prueba unitaria recalcula el hash del script de tema de `index.html` y falla si no coincide con la CSP.

## 7. Secretos

| Variable | Dónde | Pública |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Navegador | Sí, por diseño (RLS protege los datos) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo funciones de Vercel | **No** |
| `INTAKE_ORIGIN_SALT` | Solo funciones de Vercel | **No** |
| `TURNSTILE_SECRET_KEY` | Solo funciones de Vercel | **No** |

- `.env*` ignorado (salvo `.env.example`, sin valores). El código solo lee variables `VITE_` (prueba unitaria).
- `npm run test:security`: escanea el bundle y todo lo que agrega esta rama (commits, cambios, archivos nuevos) buscando claves secretas de Supabase, JWT con rol `service_role`, claves privadas, cadenas de conexión con contraseña, tokens de Mercado Pago, Resend y GitHub. Se verificó que detecta claves plantadas.
- Las pruebas locales usan secretos aleatorios generados en cada ejecución y destruidos al final. Ninguna credencial de otro proyecto se leyó ni se usó.

## 8. Resultados de pruebas de acceso

| Suite | Resultado |
| --- | --- |
| pgTAP `02_acceso.sql`: anon, usuaria común y administradora contra cada grupo de tablas, vistas y funciones | 29/29 |
| pgTAP `03_ingreso_y_privacidad.sql` | 43/43 |
| pgTAP `01_esquema.sql` (RLS en todas las tablas, índices de FK, tipos de dinero) | 13/13 |
| pgTAP `04_integridad.sql` (monedas, pagos, versiones) | 32/32 |
| Integración Auth + API REST | 17/17 |
| E2E de acceso (simulado) | 17/17 |
| Integración real local (`npm run test:local`): Auth, RLS, ingreso, acceso anónimo | 8/8 |
| Encabezados y CSP en Chrome | 7/7 |

## 9. Pendiente por falta de infraestructura (no ejecutado)

- Políticas de Storage: el contenedor local no incluye el servicio de Storage. La migración crea buckets y políticas solo si `storage.objects` existe; se probarán en el proyecto remoto.
- Correo real de recuperación (sin SMTP local): se probó la llamada y la respuesta, no la entrega.
- Función de ingreso desplegada en Vercel y verificación real de Turnstile (el código está probado en local).
- Límites de Auth del servidor (dependen de la configuración del proyecto remoto).
