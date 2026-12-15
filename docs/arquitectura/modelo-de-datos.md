# Modelo de datos

Migraciones: [supabase/migrations](../../supabase/migrations). Todo en el esquema `public` con RLS; funciones internas en `private` (no expuesto por la API).

## Convenciones técnicas

| Tema | Decisión |
| --- | --- |
| Claves | `uuid` con `gen_random_uuid()`. Historiales de alto volumen: `bigint identity`. |
| Dinero | `numeric(14,2)` + columna `currency` (`ARS`/`USD`) en cada fila. Nunca `float` ni `money` (lo verifica una prueba). Importes calculados por la base (`quote_items.amount` es una columna generada). |
| Monedas | Ningún total suma monedas distintas: las vistas agrupan por moneda. Una conversión es un registro (`currency_conversions`) con tasa derivada de los importes reales, fuente y los dos movimientos que vincula. |
| Fechas | Fechas de negocio (vencimientos, renovaciones, pagos) en `date`, interpretadas en `app_settings.timezone` (America/Argentina/Buenos_Aires). Eventos (creación, envío, anulación) en `timestamptz` (UTC). |
| Integridad | Claves foráneas en todas las relaciones, con `on delete restrict` en lo comercial (no se borra un cliente con historial) y `cascade` solo en partes propias (notas, ítems, contactos). Cada clave foránea tiene índice (prueba automática). |
| Borrado | Documentos comerciales: **no se borran**, se archivan (`archived_at`). Pagos: no se borran ni editan, se anulan con motivo. Presupuestos enviados: congelados; los cambios van en una versión nueva. Datos personales de solicitudes: anonimizables a pedido (`erase_lead`). |
| Auditoría | `audit_log` de solo agregado, escrito por trigger (quién, cuándo, antes y después) en tablas sensibles. Nadie lo edita desde la API. |
| Textos | Límites de largo en la base para todo texto libre; formatos validados (correo, teléfono, CUIT, URL https, rutas de archivos sin `..`). |
| Estados | Enumeraciones mínimas para operar. Sus nombres y transiciones definitivas son **decisiones comerciales pendientes** ([decisiones-pendientes.md](decisiones-pendientes.md)). |

## Diagrama entidad-relación

```mermaid
erDiagram
  auth_users ||--o| admin_users : "es"
  admin_users ||--o| admin_preferences : tiene
  portfolio_projects ||--o{ portfolio_images : muestra
  tech_groups ||--o{ technologies : agrupa
  portfolio_projects |o--o{ leads : "referencia"
  clients |o--o{ leads : "convierte en"
  leads ||--o{ lead_notes : tiene
  leads ||--o{ lead_status_history : registra
  clients ||--o{ client_contacts : tiene
  clients ||--o{ client_projects : contrata
  portfolio_projects |o--o{ client_projects : "se muestra como"
  client_projects ||--o{ contracted_services : incluye
  client_projects ||--o{ project_tasks : tiene
  client_projects ||--o{ project_deliveries : entrega
  clients |o--o{ documents : "documentación"
  quote_templates ||--o{ quote_template_sections : tiene
  leads |o--o{ quotes : "se presupuesta"
  clients |o--o{ quotes : recibe
  quotes ||--|{ quote_versions : versiona
  quote_versions ||--o{ quote_sections : tiene
  quote_versions ||--o{ quote_items : detalla
  documents |o--o{ quote_versions : "PDF"
  clients ||--o{ billing_agreements : acuerda
  billing_agreements |o--o{ charges : genera
  quotes |o--o{ charges : origina
  charges |o--o{ payments : "se cancela con"
  payment_methods |o--o{ payments : medio
  documents |o--o{ payments : comprobante
  charges ||--o{ payment_reminders : recuerda
  clients |o--o{ communications : historial
  leads |o--o{ communications : historial
  providers ||--o{ infra_services : provee
  clients |o--o{ infra_services : usa
  providers |o--o{ subscriptions : cobra
  finance_categories |o--o{ finance_movements : clasifica
  payments |o--o| finance_movements : "ingreso de"
  finance_movements ||--o| currency_conversions : "egreso/ingreso"
```

## Diccionario de datos

### Administración y configuración (migración 1)
| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `admin_users` | Cuentas con acceso a la administración | `user_id` → `auth.users`, `display_name`, `role` (`owner`), `active`, `mfa_required` | Alta y cambio de rol solo con `service_role` o SQL. Cada cuenta ve solo su fila. Auditada. |
| `admin_preferences` | Tema y preferencias por administradora | `user_id`, `theme`, `preferences` (jsonb objeto) | Cada una ve y edita la suya. |
| `app_settings` | Configuración general (una fila) | `timezone`, `default_currency`, `intake_max_per_window`, `intake_window_minutes`, `consent_text_version` | Solo administradoras. |
| `audit_log` | Historial de cambios | `actor_id`, `actor_role`, `table_name`, `record_id`, `action`, `old_data`, `new_data` | Solo lectura (administradoras). Lo escribe `private.audit_row()`. |

### Contenido público (migración 2)
| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `portfolio_projects` | Proyectos de la galería | `slug`, `name`, `kind`, `type_label`, `need`, `solution`, `features[]`, `technologies[]`, `status`, `access_kind`/`access_url`/`access_note`, `sort_order`, `featured`, `visibility`, `published_at` | Visible al público solo si `publico` + `published_at` ≤ ahora. Enlace público solo https. |
| `portfolio_images` | Capturas | `storage_path`, `alt` (obligatorio), `width`, `height`, `kind`, `review` (`aprobada`/`revision`/`excluida`), `sort_order` | Público: solo `aprobada` de proyectos publicados. Rutas sin `..`. |
| `services_offered` | Servicios de la landing | `title`, `description`, `visibility` | Público: solo publicados. |
| `tech_groups`, `technologies` | Desplegable de tecnologías | `group_id`, `name`, `verified`, `evidence` | Público: solo `verified`. |
| `professional_profile` | Datos profesionales y de contacto (una fila) | `display_name`, `bio`, `linkedin_url`, `whatsapp_number`, `contact_email`, `cv_storage_path` | Lectura pública; edición de administradoras. |

### Clientes y proyectos (migración 3)
| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `clients` | Personas o empresas | `kind`, `name`, `legal_name`, `tax_id` (11 dígitos), `notes`, `archived_at` | No se borra con historial: se archiva. |
| `client_contacts` | Contactos del cliente | `name`, `role`, `email`, `phone`, `is_primary` | Un solo principal por cliente. |
| `client_projects` | Proyectos contratados | `status`, `started_on`, `delivered_on`, `portfolio_project_id` | Entrega ≥ inicio. |
| `contracted_services` | Servicios dentro de un proyecto | `kind`, `description`, `started_on`, `ended_on` | |
| `project_tasks` | Tareas | `status`, `due_on`, `done_at` | `hecha` ⇔ `done_at`. |
| `project_deliveries` | Entregas | `title`, `delivered_on`, `notes` | |
| `documents` | Metadatos de archivos privados | `storage_path`, `mime_type` (PDF/PNG/JPEG/WebP), `size_bytes` (≤ 10 MB), `sha256` | El archivo vive en el bucket privado. |

### Solicitudes (migración 4)
| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `leads` | Pedidos del cotizador u otras vías | contacto (`contact_name`, `business_name`, `contact_channel`, `contact_value`), pedido (`solutions[]`, `rubros[]`, `rubro_other`, `features[]`, `other_needs`, `comments`, `reference_project_id`), consentimiento (`consent_given`, `consent_at`, `consent_text_version`), seguimiento (`status`, `client_id`, `archived_at`, `erased_at`) | Catálogo validado (`nose` no se combina). Contacto válido según el canal. Consentimiento obligatorio. Anonimizable. |
| `lead_notes` | Notas internas | `body`, `created_by` | Se eliminan al suprimir la solicitud. |
| `lead_status_history` | Cambios de estado | `from_status`, `to_status`, `changed_by` | Lo completa un trigger. |
| `leads` (migración 9) | Cotizador funcional | `submission_key` (única, idempotencia), `reference_label` (identificador del proyecto de referencia si no está en la base) | WhatsApp: 8 a 15 dígitos (internacional). Índice por contacto y fecha para detectar duplicados. |
| `intake_attempts` | Límite anti abuso | `origin_hash` (sha-256, nunca la IP), `accepted` | Sin acceso desde la API; se purga a las 24 h. |

### Presupuestos (migración 5)
| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `quote_templates`, `quote_template_sections` | Plantillas reutilizables | `name`, `default_conditions`, secciones ordenadas | |
| `quotes` | Presupuesto | `number` (MC-AAAA-NNNN), `title`, `lead_id`/`client_id`, `currency`, `status` | Una sola moneda por presupuesto. Necesita solicitud o cliente. |
| `quote_versions` | Versiones | `version`, `conditions`, `valid_until`, `pdf_document_id`, `sent_at` | Enviada = congelada (solo se le puede adjuntar el PDF una vez). |
| `quote_sections`, `quote_items` | Contenido y detalle | ítems: `quantity`, `unit_price`, `amount` (generado) | No se tocan si la versión fue enviada. |
| Vista `quote_version_totals` | Total por versión | en la moneda del presupuesto | `security_invoker`. |

### Cobros recurrentes (migración 6)
| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `billing_agreements` | Acuerdos recurrentes | `amount`, `currency`, `frequency`, `due_day` (1–28), `starts_on`, `ends_on`, `status` | |
| `charges` | Obligaciones de pago | `amount`, `currency`, `period_start/end`, `due_on`, `status`, `void_reason` | Moneda igual al acuerdo o presupuesto de origen. Un período por acuerdo. Anular exige motivo. |
| `payments` | Pagos registrados | `amount`, `currency`, `paid_on`, `method_id`, `reference`, `receipt_document_id`, `voided_at`, `void_reason` | Misma moneda y cliente que la obligación. No se borran ni editan: se anulan con motivo. |
| `payment_methods` | Medios de pago | `name`, `kind` | |
| `payment_reminders` | Recordatorios | `channel`, `scheduled_for`, `status`, `sent_at` | No se envía nada todavía. |
| `communications` | Historial de comunicación | `channel`, `direction`, `summary`, `occurred_at` | Con cliente o solicitud. |
| Vista `charge_balances` | Pagado y saldo por obligación | excluye pagos anulados | |

### Infraestructura y finanzas (migración 7)
| Tabla | Propósito | Campos clave | Reglas |
| --- | --- | --- | --- |
| `providers` | Proveedores | `name`, `kind`, `website` (https) | |
| `infra_services` | Dominios, hosting, bases, correo | `kind`, `name`, `client_id`, `project_id`, `payer` (`mc`/`cliente`), `billing_cycle`, `cost_amount` + `cost_currency`, `renews_on`, `auto_renew` | Nunca credenciales. |
| `finance_categories` | Categorías | `name`, `kind` (`ingreso`/`egreso`) | La categoría coincide con el tipo de movimiento. |
| `subscriptions` | Gastos recurrentes propios | `amount`, `currency`, `frequency`, `next_charge_on` | |
| `finance_movements` | Ingresos y egresos | `kind`, `occurred_on`, `amount`, `currency`, vínculos a cliente/proyecto/pago/suscripción/servicio | El ingreso de un pago coincide en moneda e importe; un pago genera como mucho un ingreso. |
| `currency_conversions` | Conversiones explícitas | `from_*`, `to_*`, `rate` (generada), `source`, `out_movement_id`, `in_movement_id` | Monedas distintas y coherentes con sus movimientos. |
| Vistas `finance_monthly_totals`, `infra_upcoming_renewals` | Reportes | siempre por moneda | |

## Lo que deliberadamente NO está

- Multiempresa, equipos, permisos finos: se agregan cuando exista la necesidad (el enum `admin_role` se amplía sin rehacer nada).
- Reglas de vencimiento, recargos, prórrogas, generación automática de obligaciones, numeración fiscal, impuestos, facturación electrónica.
- Plazos de conservación: no se inventaron ([privacidad.md](privacidad.md)).
