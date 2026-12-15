# Cotizador: recepción de solicitudes (Bloque 4)

## Recorrido

```
Navegador (#/lab/cotizador)
  │  valida cada paso (logic.ts) y todo junto antes de enviar (validateAll)
  │  arma el envío normalizado (submission.ts · buildPayload)
  ▼
POST /api/solicitudes            ← misma lógica en local (plugin de Vite) y en Vercel (api/solicitudes.ts)
  │  server/solicitudes.ts · handleSolicitud
  │  1. método POST, Content-Type JSON, Origin permitido
  │  2. cuerpo ≤ 16 KB
  │  3. esquema estricto (checkPayload): sin campos de más, catálogo, reglas, largos, contacto
  │  4. campo trampa «website» → se responde «ok» sin guardar
  │  5. Turnstile (solo si TURNSTILE_SECRET_KEY está definida)
  │  6. origen = sha256(sal:IP); nunca se guarda la IP
  ▼
submit_quote_request(payload, origin_hash)   ← función de Postgres, solo service_role
     idempotencia por submissionKey → límite por origen → duplicado de contenido (10 min)
     → inserta en leads con estado «nuevo» y origen «cotizador»
```

## Qué se guarda

| Campo | Columna |
| --- | --- |
| Identificador y fecha de recepción | `id`, `created_at` |
| Nombre, emprendimiento | `contact_name`, `business_name` |
| Rubros (y «otro») | `rubros[]`, `rubro_other` |
| Soluciones y funciones | `solutions[]`, `features[]`, `other_needs` |
| Canal y dato de contacto | `contact_channel`, `contact_value` (WhatsApp: 8 a 15 dígitos, formato internacional sin «+») |
| Comentarios | `comments` |
| Proyecto de referencia | `reference_project_id` si el proyecto está publicado en la base; si no, `reference_label` con el identificador del proyecto |
| Consentimiento | `consent_given`, `consent_at`, `consent_text_version` |
| Estado inicial y origen | `status = nuevo`, `source = cotizador` |
| Clave del envío | `submission_key` (única): un reintento nunca duplica |

## Duplicados y reintentos

- El navegador genera un `submissionKey` y lo conserva mientras las respuestas no cambien. Si la respuesta se pierde (corte de red) y la persona reintenta, la base reconoce la clave y responde «ok» sin insertar otra fila ni contar otro intento.
- Mismo contacto y mismo contenido dentro de 10 minutos, aunque sea con otra clave, también se responde «ok» sin duplicar.
- El botón queda en «Enviando…» y no acepta otro clic hasta que el servidor responde.

## Respuestas

| Código | HTTP | Mensaje para la persona |
| --- | --- | --- |
| éxito | 201 | Pantalla «¡Recibí tu solicitud!» |
| `invalid` | 400 | Algunos datos no se pudieron validar… |
| `consent_required` | 400 | Necesito tu consentimiento… |
| `captcha` | 400 | No pude confirmar que la solicitud la envía una persona… |
| `rate_limited` | 429 + `Retry-After` | Recibí varias solicitudes seguidas… (y enlace a WhatsApp) |
| `unavailable` | 503 | No pude guardar tu solicitud… Tus respuestas siguen acá |
| `network` | — | No hay conexión… Tus respuestas siguen acá |

Ningún mensaje incluye detalles internos. Ante cualquier error las respuestas se conservan y se puede reintentar.

## Variables

| Variable | Dónde | Para qué |
| --- | --- | --- |
| `VITE_INTAKE_ENABLED` | navegador | `true` solo donde el guardado está configurado y verificado. Si no, el cotizador muestra «Demostración» y no envía. |
| `VITE_TURNSTILE_SITE_KEY` | navegador | Clave pública de Turnstile. Vacía = sin CAPTCHA. |
| `SUPABASE_URL` o `SUPABASE_REST_URL` | servidor | API REST de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | servidor | Llama a `submit_quote_request`. Nunca con prefijo `VITE_`. |
| `INTAKE_ORIGIN_SALT` | servidor | Sal del hash de origen |
| `TURNSTILE_SECRET_KEY` | servidor | Si está, el servidor exige el token |
| `INTAKE_ALLOWED_ORIGINS` | servidor | Orígenes permitidos, separados por coma (además del propio) |

## CAPTCHA (Cloudflare Turnstile)

Implementado y apagado por defecto. Para probarlo sin cuenta, Cloudflare publica claves oficiales de prueba:

| Uso | Clave de sitio | Clave secreta |
| --- | --- | --- |
| Siempre pasa | `1x00000000000000000000AA` | `1x0000000000000000000000000000000AA` |
| Siempre falla | `2x00000000000000000000AB` | `2x0000000000000000000000000000000AA` |

Con la clave de sitio en `.env.local` y la secreta en el entorno del servidor, el widget aparece en el resumen. La verificación contra `challenges.cloudflare.com` necesita internet y **no se probó en esta ronda**. En producción hace falta crear el sitio en Cloudflare (gratis): requiere autorización.

## Pruebas

- Unitarias: `tests/unit/submission.test.ts`, `tests/unit/intake-server.test.ts`, `tests/unit/cotizador.test.ts`.
- E2E con servidor simulado: `tests/e2e/cotizador-envio.spec.ts`.
- Integración real (base, Auth, función): `npm run test:local` (`tests/local/integracion.spec.ts`).
- SQL: `supabase/tests/03_ingreso_y_privacidad.sql`.

## No verificado

- La función en Vercel (`api/solicitudes.ts`): comparte el código con el servidor local, pero no se desplegó.
- Turnstile real.
