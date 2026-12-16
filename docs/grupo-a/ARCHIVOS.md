# Archivos principales — segunda revisión

## Presentación

- `src/admin/AdminWorkspace.tsx`, `Navigation.tsx`, `PreviewApp.tsx`: shell, menú definitivo y providers.
- `src/admin/Modal.tsx`, `components.tsx`, `workspace-ui.tsx`, `payment-ui.tsx`: componentes compartidos.
- `src/admin/Dashboard.tsx` y `modules/{Requests,Quotes,QuoteForm,Clients,Payments,Statistics,Settings}.tsx`: vistas y operaciones.
- `src/admin/revision.css`: tratamiento visual y responsive.

## Datos y lógica

- `src/admin/{types,demo,store,billing,dates,model,document}.ts`.
- `src/admin/exchangeContext.ts` y `exchange.tsx`.

Se retiraron `Charts.tsx`, `modules/Projects.tsx` y `modules/Infrastructure.tsx`. Los datos útiles permanecen como seguimientos de clientes y costos internos.

## Validación y evidencia

- `tests/unit/admin-a.test.ts`.
- `tests/admin/{admin,layout,extended}.spec.ts`.
- `tests/admin/capture.mjs`, `production-check.mjs`, `public-review.config.mjs`.
- `docs/grupo-a/revision-2/{DECISIONES,CAPTURAS}.md` y `capturas/`.
- Documentación principal actualizada en `docs/grupo-a/`.

No se editaron componentes públicos, cotizador, autenticación, archivos de Supabase, dependencias ni configuración productiva.
