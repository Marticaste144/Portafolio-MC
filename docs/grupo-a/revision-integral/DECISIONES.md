# Decisiones y reglas provisionales para revisión

## Diseño aplicado

1. **Inicio funcional:** «Resumen de actividad», con cobrado, pendiente, clientes activos y solicitudes nuevas. Cobrado e ingresos no aparecen como dos métricas distintas del mismo dinero.
2. **Navegación:** la estructura solicitada se respeta literalmente. Configuración está únicamente en el bloque inferior; el control de expansión se mueve al lateral. En móvil, el encabezado necesita el botón para abrir ese lateral.
3. **Densidad legible:** fuentes de 14–15 px, metadatos de 12 px, encabezados hasta 36 px. Las tablas usan filas que admiten nombres completos; la preferencia compacta reduce espacios y conserva el tamaño del texto.
4. **Detalles en pestañas:** clientes y proyectos evitan una ficha interminable. Formularios extensos de presupuesto se abren como página completa; pago y renovación usan panel lateral; confirmaciones usan modal.
5. **Vidrio contenido:** material en la navegación; contenido operativo en superficies planas, con bordes y reflejos leves.
6. **Documentos:** la vista previa es de contenido, explícitamente provisional. La descarga actual es `.txt`, nunca un PDF presentado como definitivo.

## Solicitudes — reglas pedidas, no inferidas

- Solo Nueva, Presupuesto enviado, Contratada y Archivada.
- Abrir marca lectura; no cambia estado comercial.
- Crear, editar, duplicar, previsualizar o descargar contenido no confirma envío.
- Guardar un borrador de WhatsApp no abre una aplicación externa ni marca un mensaje como enviado.
- Confirmar el envío cambia la solicitud relacionada a Presupuesto enviado, salvo que ya esté contratada o archivada.
- Convertir en cliente vincula la ficha y los presupuestos asociados. Repetir la acción no duplica el cliente.

## Comportamientos provisionales a aprobar antes de servicios reales

| Tema | Comportamiento del prototipo | Decisión posterior |
| --- | --- | --- |
| Identidad del cliente | Al contratar se reutiliza una ficha cuyo nombre de negocio coincide; si no existe se crea una | Definir identificadores y criterios reales de deduplicación |
| Recuperar solicitud | Recupera el estado previo al archivo; se conserva historial | Confirmar si requiere condiciones adicionales |
| Solicitud contratada | No ofrece archivar en la ficha | Definir tratamiento histórico de contratadas |
| Presupuestos | Borrador, Enviado y Aceptado; duplicar siempre crea Borrador | Confirmar estados y aprobación comercial definitivos |
| Versiones | Guardar edición agrega una entrada de versión; no hay restauración de contenido de versiones antiguas | Definir snapshots, permisos y documentos definitivos |
| Cliente nuevo | Se crea con abono «A definir»; no se copia automáticamente un plan comercial | Acordar selección de propuesta/plan y alta real de servicios |
| Pago | Se registra el importe completo del cobro, sin parciales ni recargos | Definir imputación, pagos parciales y conciliación |
| Cobrado del período | Cobros del período con pago registrado; Inicio/Estadísticas usan fecha efectiva de pago para ingresos | Confirmar reglas y nombres en la implementación económica |
| Recursos | Renovaciones y próxima fecha se registran manualmente; ningún proveedor se contacta | Definir frecuencia, vencimientos y automatizaciones reales |
| Costos propios | Solo renovaciones a cargo propio entran en resultado; lo pagado directamente por clientes se distingue | Confirmar alcance contable y costos trasladables |
| Recurrente estimado | Costo anual dividido por 12 para la referencia mensual; no implica un egreso mensual real | Acordar tratamiento contable definitivo |
| Resultado neto | Cobrado menos costos propios registrados; no incluye impuestos ni otros conceptos | Definir reglas con información real antes de llamar al resultado definitivo |
| Conversión | Contratadas / recibidas de la cohorte del período; presupuestos enviados se cuentan por fecha de envío | Confirmar indicadores comerciales finales |
| Proyectos | Seis etapas de muestra; avance calculado desde hitos completados | Confirmar estados y necesidades reales de seguimiento |
| Seguridad | Vista representativa de contraseña y segundo factor, sin campos que soliciten secretos | Toda la funcionalidad real corresponde al acceso existente |
| Cerrar sesión | Cierra el espacio visual y permite volver; no toca tokens o sesión de producción | Conectar con el callback real solo durante integración autorizada |

Precios, planes, condiciones, contactos, negocios y proveedores de las fixtures son referencias ficticias para evaluar pantallas. No son recomendaciones de contratación ni decisiones comerciales aprobadas.

## Límites técnicos conocidos

- Persistencia de un solo navegador, sin sincronización entre pestañas/dispositivos ni base remota.
- Los importes usan números de presentación; la implementación financiera real deberá acordar precisión y contratos de datos.
- Las preferencias de seguridad no activan contraseña, 2FA, emails o push. No se guarda ninguna credencial.
- Los enlaces de proyecto y repositorio usan dominios `.test` y no se abren como servicios reales.
- El selector de período incluye los existentes y los nuevos que se creen. La fecha de referencia del conjunto sigue fija en 15/12/2026.
- La prueba móvil usa Chrome con viewport y capacidades emuladas. Falta validación táctil y de teclado del sistema en dispositivos físicos, Safari y Firefox.
