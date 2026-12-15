# Arquitectura del Grupo A

## Carpetas y responsabilidades

```text
admin-preview.html                    Entrada exclusiva de revisión local
src/admin/
  preview.tsx                         Guardia DEV y carga diferida
  PreviewApp.tsx                      Providers existentes + adaptador demo
  AdminWorkspace.tsx                   Shell, rutas, carga, preferencias y paneles
  Navigation.tsx                      Menú estable, escritorio y móvil
  Dashboard.tsx                       Resumen, evolución y composición de solicitudes
  Pages.tsx                           Preparación de módulos, configuración y biblioteca
  components.tsx                      Primitivas administrativas nuevas
  usePreference.ts                    Lectura/escritura local tipada y tolerante a errores
  types.ts                            Interfaces de presentación y fuente reemplazable
  model.ts                            Navegación, fechas, búsqueda y agregaciones puras
  demo.ts                             Fixtures independientes y adaptador sin red
  admin.css                           Estilos operativos .a-* y responsive
playwright.admin.config.ts            Chrome en 5206, resultados en test-results/admin-a
playwright.grupo-a-regression.config.ts  Suite original en 5207, sin editar sus pruebas
tests/admin/
  admin.spec.ts                       Cobertura funcional, teclado y layout
  capture.mjs                         Capturas reproducibles
  production-check.mjs                Exclusión de demo de producción
  zoom-inspect.mjs                     Diagnóstico y captura al 200 %
tests/unit/admin-a.test.ts             Monedas, fechas, rutas, filtros y adaptador
docs/grupo-a/                         Entrega, revisión, resultados y capturas
```

Los tipos describen lo que necesita la UI, no tablas nuevas ni modificaciones de contratos de servicios. `DashboardSource.load(scenario, signal)` separa la fuente de datos. El adaptador demo no utiliza `fetch`, clientes de Supabase, credenciales ni sesiones. Cada carga clona las fixtures; cambiar un escenario no altera otro. La fecha de corte se fija en 15/12/2026 para que la revisión sea reproducible; los encabezados y la evolución se derivan de esa fecha.

Las agregaciones distinguen movimientos cobrados de cuentas pendientes. Filtran ingresos/gastos por moneda, mes y fecha de corte. No convierten divisas, no inventan tendencias ni definen moras. La tabla pagina antes de renderizar. Los estilos usan los tokens y fuentes existentes; no se agregan librerías de componentes o gráficos.

Las preferencias de Grupo A usan claves `mc-admin-a-*`; tema e importes reutilizan las claves existentes `mc-theme` y `mc-amounts-hidden` dentro de este origen local independiente. No se guarda información comercial. El aviso de almacenamiento bloqueado se aplica a las preferencias propias; los providers heredados de tema/importes mantienen su tolerancia existente sin aviso adicional.

## Integración posterior propuesta — no ejecutada

No hay archivos compartidos modificados ni conflictos de contenido esperados con la lista de cambios de Claude observada al comenzar. El único ajuste compartido futuro será montar esta presentación dentro de la ruta privada autorizada, después de la verificación de sesión y administradora que ya existe en `src/lab/views/Privado.tsx`. No reemplazar ese archivo completo ni omitir sus estados de acceso.

Punto mínimo de composición sugerido, para adaptar sobre la versión FINAL de Claude:

```tsx
// Solo después de que la ruta existente haya verificado sesión y permiso admin.
// No copiar este ejemplo en la entrada pública ni usar PreviewApp en producción.
return <AdminWorkspace source={authenticatedDashboardSource} />;
```

`authenticatedDashboardSource` es un nombre ilustrativo, no un servicio implementado ni un contrato impuesto al otro agente. El próximo grupo debe acordar su mapping con los servicios existentes y mantener RLS/autorización. El tipo `AdminSessionBridge` reserva los datos de presentación y el callback de cierre de sesión para esa composición; actualmente no se conecta a Auth y el cierre se identifica como pendiente.

Adaptaciones que deben revisarse juntas:

1. Confirmar las ramas y el estado limpio de ambos trabajos después de la aprobación de la usuaria. Preservar el trabajo sin confirmar de Claude.
2. Crear una rama/worktree de integración desde la versión final de Claude. Revisar el diff de esta rama contra `d4efbbf` antes de incorporar sus archivos nuevos. No ejecutar la integración en el worktree activo del otro agente.
3. Incorporar los archivos de Grupo A aprobados. Mantener `admin-preview.html`, `preview.tsx`, `PreviewApp.tsx` y `demo.ts` fuera del punto de entrada de producción.
4. En la ruta privada autorizada, conservar la verificación existente y montar únicamente `AdminWorkspace` con el adaptador autenticado acordado. Retirar la marca demo de la presentación real cuando los datos sean reales; no cambiarla antes.
5. Conectar perfil y cierre de sesión mediante el callback del acceso existente. No duplicar almacenamiento de tokens, políticas, cliente Auth ni formularios de contraseña.
6. Acordar el enrutamiento: esta revisión usa hashes locales simples (`#/clientes?data=demo`) porque tiene una entrada separada. La integración debe ampliar el router existente bajo su ruta privada, evitando colisiones con anclas de landing. Extraer el pequeño controlador de hash de `AdminWorkspace` y pasar módulo/onNavigate desde ese router. No copiar estos hashes al router público sin adaptar.
7. Montar providers existentes una sola vez y dejar la biblioteca y herramientas de escenarios limitadas a DEV. Evaluar carga diferida para que el bundle público no incorpore administración.
8. Ejecutar pruebas de acceso sin sesión, permiso insuficiente, sesión vencida y cierre, además de las de administración y regresión. Resolver con Claude el problema heredado CRLF/hash CSP y las aserciones de pruebas que fijan otro puerto.
9. La integración y cualquier publicación requieren una decisión posterior de la usuaria. No hay merge, push o deploy en esta entrega.

No se preparó un parche sobre `Privado.tsx`: la versión activa está siendo desarrollada en paralelo. Este punto de composición y los archivos aislados son la propuesta revisable, sin modificar el control de acceso.

## Riesgos y límites

- Esta entrega es funcional para revisión con datos ficticios; los módulos comerciales siguen pendientes por alcance.
- El router de la preview no es el router productivo. Su adaptación debe realizarse dentro de la ruta autorizada, junto a Claude.
- La ausencia de cambios de archivos compartidos reduce conflictos de Git; no elimina las decisiones de integración de rutas, providers y fuentes de datos.
- Los límites de longitud y validación de los futuros formularios deberán acordarse con los servicios reales. El formulario de la biblioteca es solo un ejemplo local.
- El centro de notificaciones no es una bandeja sincronizada. Los identificadores demo y su lectura son locales.
- Los importes son números de presentación en esta etapa. La implementación financiera real deberá respetar la precisión y las reglas que se acuerden con la base, sin convertir esta agregación de UI en un libro contable.
- La ruta histórica del laboratorio se conserva como estaba en el commit base. El aislamiento probado se refiere a la nueva entrada de Grupo A.
