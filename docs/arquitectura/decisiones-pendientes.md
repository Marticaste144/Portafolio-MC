# Decisiones comerciales pendientes

El modelo tiene lo mínimo para operar. Estas reglas **no se inventaron**: necesitan una decisión de Martina antes de implementarlas.

| # | Tema | Pregunta | Estado actual en el modelo |
| --- | --- | --- | --- |
| 1 | Estados de solicitudes | ¿Alcanzan nuevo, en seguimiento, presupuestado, ganado, perdido, descartado? ¿Hay transiciones prohibidas? | Enum con esos estados; cualquier transición; historial automático |
| 2 | Estados de presupuestos | ¿Borrador, enviado, aceptado, rechazado, vencido? ¿Quién marca el vencimiento? | Enum mínimo; versiones enviadas congeladas |
| 3 | Validez de presupuestos | ¿Cuántos días por defecto? | `valid_until` opcional por versión |
| 4 | Numeración | ¿MC-AAAA-NNNN sirve? ¿Reinicia cada año? | Secuencia única, no reinicia |
| 5 | Vencimientos y recargos | ¿Hay recargo por mora? ¿Prórroga? ¿Desde qué día se considera vencido? | Solo `due_on`; sin recargos |
| 6 | Generación de obligaciones | ¿Se generan solas cada mes desde el acuerdo o se cargan a mano? | A mano; la base impide duplicar un período |
| 7 | Recordatorios | ¿Por qué canal, cuántos días antes y después? ¿Se envían solos? | Tabla preparada; no se envía nada |
| 8 | Conversiones | ¿Qué fuente de cotización (oficial, MEP, la del día del pago)? | Se registra la usada en cada conversión |
| 9 | Plazos de conservación | Ver [privacidad.md](privacidad.md) | Solo purga de intentos a 24 h |
| 10 | MFA | ¿Exigir segundo factor (TOTP) desde el primer día? | Recomendado; columna lista, no exigido |
| 11 | Más roles | ¿Habrá otra persona con acceso (contadora, colaborador)? ¿Con qué permisos? | Un solo rol `owner` |
| 12 | CAPTCHA | ¿Turnstile visible, invisible, o solo límite por origen? | Límite por origen implementado; CAPTCHA no |
| 13 | Plan de Vercel | Hobby es no comercial: ¿pasar a Pro? | Sin decidir |
| 14 | Plan de Supabase | ¿Free con exportación manual o Pro con copias diarias? | Sin decidir |
| 15 | Publicación de capturas | ¿Flujo de aprobación antes de pasar una imagen al bucket público? | Estado `revision`/`aprobada`/`excluida`; solo `aprobada` es pública |
| 16 | Facturación fiscal | ¿Se integra facturación electrónica (AFIP/ARCA)? | Fuera de alcance |
