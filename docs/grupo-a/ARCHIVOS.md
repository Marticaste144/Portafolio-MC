# Archivos principales — tercera revisión

## Componentes y vistas

- `src/admin/{components,Modal,Popover,Notifications,Fields,exchange,payment-ui,workspace-ui,AdminWorkspace}.tsx`.
- `src/admin/Dashboard.tsx`.
- `src/admin/modules/{Clients,Payments,Statistics,Requests,Quotes,QuoteForm,Settings,ServiceFollowUp}.tsx`.
- `src/admin/revision3.css`.

## Datos y lógica

- `src/admin/{client-model,insights,locale}.ts`: nuevas unidades puras de programación, estadísticas y localización.
- `src/admin/{store,model,types,demo}.ts`: adaptación compatible sobre el estado existente.
- `billing.ts`, `dates.ts`, `document.ts` y `exchangeContext.ts` mantienen sus responsabilidades previas.

## Pruebas y evidencia

- `tests/unit/admin-a.test.ts`: 34 pruebas de lógica.
- `tests/admin/{admin,extended,layout,revision3}.spec.ts` y `helpers.ts`.
- `tests/admin/capture.mjs`: 96 capturas, manifest e índice.
- `docs/grupo-a/revision-3/` y documentación principal actualizada.

No se modificaron archivos de landing/laboratorio público, cotizador, autenticación, Supabase, dependencias, configuración productiva ni el worktree del Grupo C. Las capturas anteriores permanecen como historial.
