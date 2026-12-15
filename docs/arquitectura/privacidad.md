# Privacidad y conservación de datos

> Documento técnico. **No es asesoramiento legal.** Antes de recibir solicitudes reales conviene revisar el texto de consentimiento y los plazos con una persona idónea (Ley 25.326 de Protección de Datos Personales, Argentina).

## Qué datos se guardan y por qué

| Dato | Origen | Finalidad | Dónde |
| --- | --- | --- | --- |
| Nombre, negocio, medio de contacto (WhatsApp, correo o teléfono) | Cotizador | Responder la solicitud | `leads` |
| Lo pedido (soluciones, rubro, funcionalidades, comentarios) | Cotizador | Preparar el presupuesto | `leads` |
| Consentimiento: sí/no, fecha y versión del texto | Cotizador | Poder demostrar qué aceptó la persona | `leads` |
| Hash del origen de la solicitud | Servidor | Límite anti abuso | `intake_attempts` (24 h) |
| Datos de clientes, contactos, proyectos, presupuestos, cobros | Carga manual | Gestión del negocio | tablas privadas |
| Comprobantes y documentos | Carga manual | Respaldo | bucket privado + `documents` |

**No se guarda:** dirección IP, navegador, ubicación, cookies de seguimiento, contraseñas de clientes ni credenciales de servicios (`infra_services` registra el servicio, nunca el acceso).

## Minimización
- Campos opcionales donde no hacen falta (negocio, comentarios).
- Un solo medio de contacto, el que elige la persona.
- Límites de largo en todos los textos libres.

## Acceso
Solo la administradora, con sesión y RLS ([seguridad.md](seguridad.md)). Todo cambio en solicitudes, clientes, presupuestos y pagos queda en `audit_log`.

## Supresión a pedido
`erase_lead(id)` (administradora):
- borra nombre, negocio, contacto, comentarios y textos libres;
- elimina las notas internas y las comunicaciones ligadas solo a esa solicitud;
- reemplaza los datos personales de la auditoría por `{"erased": true}`;
- deja la fila con lo no personal (fecha, estado, soluciones pedidas) para no romper estadísticas ni presupuestos asociados.

Verificado con pruebas: después de suprimir, no queda el correo en ninguna tabla ni en la auditoría.

Si la solicitud ya se convirtió en cliente, la supresión de datos de cliente se resuelve a mano: los registros comerciales (presupuestos, pagos) pueden tener obligación de conservación.

## Conservación
**Los plazos no se definieron** porque dependen de decisiones comerciales y legales ([decisiones-pendientes.md](decisiones-pendientes.md)). Lo único automático hoy es la purga de `intake_attempts` a las 24 h. Propuesta para decidir:

| Dato | Propuesta |
| --- | --- |
| Solicitudes descartadas o perdidas | Anonimizar a los 12 meses |
| Solicitudes ganadas | Mientras dure la relación comercial |
| Presupuestos, pagos, movimientos | Lo que exija la normativa contable y fiscal aplicable |
| Auditoría | 24 meses |

## Copias de seguridad
El plan gratuito de Supabase no incluye copias descargables. Hasta pasar a un plan pago: exportación manual mensual con `pg_dump`, guardada cifrada fuera del repositorio. Las copias heredan las supresiones solo al rotar; documentarlo en el aviso de privacidad.

## Texto de consentimiento
La versión vigente se guarda en `app_settings.consent_text_version` y en cada solicitud. Cambiar el texto requiere cambiar la versión.
