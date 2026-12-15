# Arquitectura del prototipo integral

## Límite de esta etapa

Se implementan presentación e interacciones locales sobre registros ficticios. No se implementan servicios productivos del Grupo B, controles de acceso nuevos, clientes de Supabase, contratos de API, automatizaciones o reglas contables definitivas. La ruta privada real y el trabajo de Claude permanecen intactos.

`admin-preview.html` carga `preview.tsx`, que exige `import.meta.env.DEV` antes de importar `PreviewApp`. Esta última compone los providers existentes de tema, movimiento e importes. El punto de entrada productivo no importa la preview; el probe también verifica que compilarla explícitamente excluya la aplicación y sus fixtures.

## Estructura

```text
src/admin/
  types.ts                  Tipos de presentación y registros relacionados
  demo.ts                   Único conjunto inicial; escenarios aislados
  store.ts                  Acciones locales puras, IDs y validación de snapshots
  storeContext.ts           Acceso tipado al estado y dispatch
  StoreProvider.tsx         Inicialización y persistencia opcional en navegador
  model.ts                  Rutas, formatos, selectores y agregaciones por moneda
  AdminWorkspace.tsx        Shell, navegación, avisos, preferencias y enrutamiento
  Navigation.tsx            Menú superior/inferior; desktop, contraído y móvil
  Dashboard.tsx             Inicio derivado del mismo estado que los demás módulos
  Charts.tsx                Gráfico compartido y alternativa tabular accesible
  components.tsx            Primitivas administrativas y panel modal accesible
  workspace-ui.tsx          Colecciones, fichas, pestañas, formularios y confirmaciones
  modules/
    Requests.tsx            Solicitudes y acciones sobre sus cuatro estados
    Quotes.tsx              Propuestas, edición, versiones y contenido provisional
    Clients.tsx             Clientes y ficha relacionada en pestañas
    Projects.tsx            Proyectos y hitos editables
    Payments.tsx            Cobros, períodos y registro de pagos
    Infrastructure.tsx      Recursos y renovaciones
    Statistics.tsx          Análisis económico/comercial del conjunto compartido
    Settings.tsx            Perfil, preferencias, seguridad representativa y reset
  admin.css                 Primitivas visuales administrativas existentes
  prototype.css             Distribución y tamaños del prototipo integral
```

No hay un bloque de fixtures por pantalla. Clientes se vinculan por ID con proyectos, presupuestos, pagos y recursos. Las solicitudes contratadas conservan su `clientId`; los presupuestos vinculan `requestId`/`clientId`. El historial general y el de cada ficha se actualizan desde las acciones, y los borradores de contacto conservan su texto por módulo/registro.

Los selectores calculan cobrado por fecha de pago, cuentas pendientes por período, costos por renovaciones registradas y resultado por moneda. No convierten divisas. Las métricas comerciales usan solicitudes y presupuestos del mismo conjunto; la conversión de solicitudes corresponde a la cohorte del período.

## Persistencia y estado

- Clave exclusiva de registros: `mc-admin-prototype-v2`. Las claves de apariencia y lectura de avisos mantienen el prefijo administrativo existente.
- La lectura valida versión, campos, colecciones, importes y referencias. Un snapshot truncado o incompatible no se presenta como información válida.
- Las actualizaciones clonan el estado y conservan relaciones; pagos y envíos repetidos no vuelven a registrarse.
- El reset usa la misma fábrica central de datos iniciales. No borra indiscriminadamente `localStorage` ni toca claves de sesión.
- Los logos se cargan desde archivos locales PNG/JPEG/WebP de hasta 300 KB, sin subida. Si se agota la cuota local, el aviso de persistencia explica la limitación.
- No se usa `fetch`, bases remotas ni enlaces operativos de contacto. Los datos de práctica no se mezclan con la aplicación publicada.

## Escenarios de revisión

La barra de desarrollo se retiró de la interfaz. Para pruebas se conservan parámetros DEV en la URL: `?data=empty`, `?data=worst`, `?data=one`, `?data=many`, `?data=loading` y `?data=error`. Estos escenarios usan instancias separadas, no sobreescriben la copia normal y entran por la misma interfaz que los datos iniciales. El modo de error permite volver al conjunto normal mediante Reintentar.

## Integración futura

Después de la aprobación visual, se deberá definir una fuente real con los contratos que acuerde Claude y montar la presentación dentro de su ruta autorizada, conservando todos los controles de sesión y permisos. No copiar el router de hashes de revisión al sitio público. Los dispatches del prototipo son simulaciones, no contratos de servidor ni mecanismos de seguridad.

La integración deberá adaptar rutas, fuente de datos y persistencia a sus servicios reales. Mantener el punto de entrada de desarrollo y las fixtures fuera del bundle público. No se preparó una modificación de `Privado.tsx` porque continúa perteneciendo al trabajo paralelo. No se realizó ninguna integración, merge o push.

Las únicas diferencias de esta revisión están en `src/admin`, su HTML de preview, pruebas propias y documentación de Grupo A. El archivo de preparación `Pages.tsx` se retiró; cada módulo ahora tiene una implementación visual completa.
