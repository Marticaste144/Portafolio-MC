# Arquitectura de MC. · Bloque 5

> Decisión técnica para convertir el portafolio en una plataforma de gestión real, con el sitio público y la administración privada en el mismo proyecto. Todo lo que se pudo implementar y verificar en local está hecho. Lo que exige recursos remotos quedó documentado y **no se creó**.

Documentos relacionados:
- [Modelo de datos y diccionario](modelo-de-datos.md)
- [Seguridad: permisos, políticas, secretos y pruebas](seguridad.md)
- [Privacidad y retención](privacidad.md)
- [Decisiones pendientes](decisiones-pendientes.md)
- [Entorno local y comandos](entorno-local.md)

## 1. Decisión

**Vite + React (SPA actual) en Vercel + Supabase (PostgreSQL, Auth, Storage) + funciones de servidor de Vercel solo para lo privilegiado.**

```
Navegador (SPA)                          Vercel                       Supabase (proyecto propio de MC)
┌───────────────────────────┐           ┌────────────────────┐       ┌──────────────────────────────────┐
│ Landing pública           │──lectura─▶│ archivos estáticos │       │ PostgreSQL                        │
│ Cotizador                 │──envío───▶│ /api/solicitudes   │──────▶│  submit_quote_request()           │
│                           │           │ (valida, CAPTCHA,  │ clave │  (solo service_role)              │
│                           │           │  hash de origen)   │ serv. │                                    │
│ #/lab/acceso, #/lab/...   │──login───────────────────────────────▶│ Auth (GoTrue): sesión JWT         │
│ Administración (Bloque 6) │──datos con JWT de la sesión──────────▶│ API REST + RLS: private.is_admin()│
│                           │──archivos con JWT────────────────────▶│ Storage: bucket privado + políticas│
└───────────────────────────┘           └────────────────────┘       └──────────────────────────────────┘
       clave pública (anon)                 clave de servicio              autorización en la base
```

### Separación entre lo público y lo privado
- **Mismo proyecto y mismo dominio**, dos superficies: la landing y el cotizador (públicos) y la administración (`#/lab/acceso` y `#/lab/privado` hoy; la interfaz completa en el Bloque 6).
- La separación real **no es la ruta**: es la base. El navegador solo tiene la clave pública (anon). Sin sesión de una administradora activa, las políticas RLS no devuelven ni aceptan datos privados, aunque alguien llame a la API a mano.
- El visitante **nunca escribe en tablas**. El cotizador enviará a una función del servidor que valida, aplica anti abuso y llama a `submit_quote_request` con la clave de servicio. Esa función solo la puede ejecutar `service_role`.

### Autenticación y sesiones
- Supabase Auth (correo + contraseña), sin registro público (`enable_signup = false`). Las cuentas se crean a mano.
- Cliente propio de 6 llamadas con `fetch` ([src/lab/auth/client.ts](../../src/lab/auth/client.ts)): inicio de sesión, renovación, cierre, recuperación, nueva contraseña y verificación de administradora. **No se agregó ninguna dependencia.** Si en el Bloque 6 conviene `@supabase/supabase-js` (Realtime, Storage con URLs firmadas), se pide autorización y se reemplaza detrás de la misma interfaz.
- Sesión en `sessionStorage` (se borra al cerrar la pestaña), renovación automática un minuto antes del vencimiento, rotación de refresh tokens con detección de reutilización (verificada contra GoTrue real), cierre de sesión que revoca en el servidor.
- Permiso de administración verificado **en la base** (`admin_users` + `private.is_admin()`), no en el frontend.
- MFA: recomendado (TOTP, gratuito en Supabase). La columna `admin_users.mfa_required` ya existe; exigir `aal2` en las políticas es una decisión pendiente porque requiere enrolar el factor antes.

### Persistencia y acceso a datos
- PostgreSQL con migraciones versionadas en [supabase/migrations](../../supabase/migrations) (formato de Supabase CLI).
- Reglas técnicas en la base (restricciones, triggers, vistas con `security_invoker`), no solo en la aplicación: aunque mañana se agregue otra interfaz, los importes, monedas, versiones de presupuestos y pagos siguen protegidos.
- En el Bloque 6, el acceso a datos se organiza en un módulo de servicios por dominio (solicitudes, clientes, presupuestos, cobros, finanzas, contenido) que usa la API REST con el JWT de la sesión. Nada de lógica de permisos en los componentes.

### Secretos fuera del navegador
- En el bundle solo pueden existir `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (públicas por diseño).
- La clave de servicio, la sal del hash de origen y el secreto del CAPTCHA viven solo en variables de entorno de Vercel (funciones de servidor). Lo verifican `npm run test:security` (escaneo del bundle y del historial) y una prueba unitaria.

### Compatibilidad con Vercel y costo
- La SPA sigue siendo estática. Las funciones de servidor de Vercel (Node) se agregan en `api/` cuando se conecte el cotizador (Bloque 4). No se creó ninguna todavía: está prohibido conectar el ingreso real en este bloque.
- Encabezados de seguridad en [vercel.json](../../vercel.json), verificados en local con `vite preview` (mismos encabezados) y Chrome: cero violaciones de CSP.

## 2. Alternativas evaluadas

| Opción | A favor | En contra | Resultado |
| --- | --- | --- | --- |
| **Supabase (Postgres + Auth + Storage + RLS)** | Postgres real con RLS; Auth con MFA TOTP incluido; Storage con políticas; plan gratuito suficiente para un solo negocio; experiencia previa en otros proyectos; se prueba 100 % en local con Docker | Plan gratuito pausa proyectos inactivos y no incluye copias diarias descargables; dependencia de proveedor (mitigada: es Postgres estándar y las migraciones son SQL plano) | **Elegida** |
| Neon / Vercel Postgres + Auth.js propio | Postgres serverless, ramas de base | Hay que construir y mantener la autenticación, sesiones, recuperación y MFA; sin Storage ni RLS integrada con la sesión | Descartada: más código propio en la parte más sensible |
| Firebase (Firestore + Auth) | Auth sólido, gratis al comienzo | Base documental: presupuestos, cobros y finanzas necesitan integridad referencial, transacciones y tipos exactos | Descartada |
| PocketBase / backend propio en un VPS | Control total, costo fijo bajo | Servidor que mantener, actualizar y respaldar; un punto único de falla; costo mensual desde el día uno | Descartada |
| Migrar a Next.js (rutas de servidor) | SSR, middleware, server actions | Reescribir una SPA que funciona; no hace falta SSR para una administración privada | Descartada por ahora; revaluable si el SEO de la landing lo pide |
| Reutilizar el proyecto de Supabase de un cliente | Cero costo extra | **Prohibido**: mezcla datos de MC con los de un cliente | Descartada |

## 3. Infraestructura necesaria

| Recurso | Para qué | Estado |
| --- | --- | --- |
| Proyecto de Supabase **exclusivo de MC** | Base, Auth, Storage | **No creado** (requiere autorización). Plan gratuito. |
| Variables de entorno en Vercel | Claves públicas y de servidor | No configuradas |
| Funciones de servidor de Vercel (`api/solicitudes`) | Ingreso del cotizador | Bloque 4, con autorización |
| Correo transaccional (SMTP propio para Auth) | Recuperación de contraseña confiable | Pendiente: el SMTP integrado de Supabase tiene límites muy bajos (pensado para pruebas) |
| CAPTCHA (Cloudflare Turnstile) | Anti spam del cotizador | Pendiente de decisión; gratuito |

## 4. Costos estimados y alternativas gratuitas

> Precios orientativos de los planes publicados; **confirmar en los sitios oficiales antes de contratar**. No se contrató nada.

| Servicio | Gratis | Si hace falta pagar |
| --- | --- | --- |
| Supabase | Plan Free: alcanza para un negocio con una administradora (base de 500 MB, 1 GB de archivos, 50.000 usuarios activos). Se pausa tras una semana sin actividad y no tiene copias diarias descargables | Plan Pro (≈ USD 25/mes): sin pausa, copias diarias, más espacio. Recomendado cuando haya datos reales de clientes |
| Vercel | Hobby: los términos lo limitan a uso **no comercial** | Pro (≈ USD 20/mes por integrante). Un portafolio que capta clientes y una administración de negocio pueden considerarse uso comercial: **decisión pendiente** |
| CAPTCHA | Cloudflare Turnstile: gratis | — |
| Correo de Auth | Resend tiene un plan gratuito acotado | Pago por volumen si crece |

Alternativa sin costo para la etapa actual: seguir en local (todo lo de este bloque funciona sin internet) y crear el proyecto Free de Supabase solo cuando se autorice el Bloque 4/6. Para no perder datos en el plan Free: exportación periódica con `pg_dump` (ver [privacidad.md](privacidad.md)).

## 5. Pasos para producción (cuando se autorice)

1. Crear un proyecto de Supabase **nuevo y exclusivo** para MC (región São Paulo, la más cercana). Plan Free.
2. Auth → desactivar registros públicos; mínimo de contraseña 12; rotación de refresh tokens activa; habilitar MFA TOTP; configurar SMTP propio; URL del sitio y lista de redirecciones (`https://<dominio>/#/lab/acceso`).
3. API → exponer solo el esquema `public` (nunca `private`).
4. Aplicar las migraciones con Supabase CLI (`supabase link` + `supabase db push`). **No** aplicar `seed.sql` en producción.
5. Crear la cuenta de Martina desde el panel (Auth → Users → Invite) y darla de alta como administradora por SQL:
   `insert into public.admin_users (user_id, display_name) values ('<uuid>', 'Martina');`
6. Vercel → variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Production/Preview); `SUPABASE_SERVICE_ROLE_KEY`, `INTAKE_ORIGIN_SALT`, `TURNSTILE_SECRET_KEY` (solo servidor).
7. Verificar en una URL de vista previa: `npm run test:security` contra el build, inicio y cierre de sesión, y que la clave pública no lea nada privado (las mismas comprobaciones de `scripts/db/auth-integration.mjs`).
8. Activar copias de seguridad (Pro) o programar la exportación.

## 6. Qué quedó verificado en este bloque

| Verificación | Cómo | Resultado |
| --- | --- | --- |
| Migraciones desde una base vacía | `npm run db:test` (contenedor propio, imagen de Supabase Postgres 17) | 8 migraciones + datos ficticios ✓ |
| Estructura, integridad y políticas | 101 pruebas pgTAP en 4 archivos | 101/101 ✓ |
| Las pruebas detectan políticas débiles | Mutación: RLS desactivada y política abierta | 5 pruebas fallan, como corresponde ✓ |
| Auth real + RLS por la API | `npm run db:test:auth` (GoTrue + PostgREST locales) | 17/17 ✓ |
| Flujos de acceso en el navegador | 13 pruebas E2E con Auth simulado | 13/13 ✓ |
| Bundle sin secretos y CSP | `npm run test:security` | ✓ (y la prueba de CSP falla si se quita el hash) |
