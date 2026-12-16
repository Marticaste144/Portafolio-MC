# Validación — tercera revisión del Grupo A

## Resultado comprobado

| Comprobación | Resultado |
| --- | --- |
| Build | Aprobado: TypeScript y Vite |
| Lint | Aprobado sin advertencias |
| Lógica administrativa | **34/34** |
| Suite completa de navegador | **49/49**, última pasada completa |
| Revisión focalizada final del calendario | **5/5**, incluyendo navegador en inglés y 360/390 px en ambos temas |
| Suite unitaria general | **80/81**, único fallo heredado CSP/CRLF |
| Suites públicas focalizadas | **9/10**: carrusel 9/9; acceso falla por puerto literal 5198 |
| Aislamiento productivo | Aprobado: preview y datos excluidos del build, incluso al compilar explícitamente esa entrada |
| Capturas | **96 imágenes** en `revision-3/capturas/`, con índice y manifest |

La matriz de vistas principales incluye 1920×1080, 1440×900, 1366×768, 768×1024, 390×844 y 360×800 en ambos temas. Son 84 recorridos de módulos principales y 42 recorridos adicionales de fichas/formularios en 1440/390/360 px, además de los flujos específicos. Se comprueban anchos, recortes, errores de ejecución, fuentes locales y ausencia de solicitudes externas al cargar las vistas.

Se comprobó que Inicio entra completo sin scroll en las tres resoluciones de escritorio solicitadas, con los datos iniciales. No se impone ese alto a escenarios con textos o importes extremos. Las cuatro métricas se mantienen alineadas en escritorio y se reorganizan en móvil.

## Flujos probados

- Lectura independiente, búsqueda/filtros/paginación, archivo/reapertura y contratación sin duplicados.
- Presupuestos, PDF válido, envío confirmado, versiones y vínculos con clientes.
- Pagos parciales y adicionales, saldos, comprobantes y anulaciones con motivo; actualización de Inicio/Clientes/Cobros/Estadísticas.
- Alta de cliente, edición general sin alterar términos, notas, seguimiento de servicio y libro mensual de pagos.
- Aumentos futuros, varias programaciones, preservación de importes anteriores y rechazo de períodos con pagos/anulaciones; persistencia después de recargar.
- Notificaciones: Todas/Sin leer, marcar todas, lectura al navegar, vacío y cierre exterior/Escape.
- Español argentino con navegador en inglés, fecha completa, calendario propio, teclado, validaciones traducidas y siete columnas visibles.
- ARS/USD sin filtrar registros, referencia ficticia, error de actualización, privacidad en valores y gráficos.
- Recordatorios exactos por día argentino, apertura y confirmación separadas, sin destinatario real; la ventana externa se intercepta en las pruebas.
- Foco, scroll, descarte, modales secundarios, contraste base, valores blancos en oscuro, movimiento reducido y apertura inmediata por teclado.

## Hallazgos nuevos corregidos

1. Los modales se estiraban por el anclaje superior/inferior con altura automática: ahora usan altura intrínseca; Registrar pago contextual mide 520 px de ancho y aproximadamente 514 px de alto en escritorio.
2. El evento de apertura del desplegable necesitaba consultar el evento nativo para posicionarse correctamente.
3. El calendario dentro del modal necesitaba la capa Popover para evitar recortes y scroll artificial.
4. Una regla descendiente del botón del calendario fijaba también el ancho de todos los días y recortaba la última columna. Se limitó al disparador y se verificaron grilla, último domingo y límites del popup. Se regeneraron las cuatro capturas afectadas.
5. El foco rectangular del SVG podía generar manchas violetas: se reemplazó por un cambio de trazo sobre el segmento enfocado.

6. El estilo heredado de los textos de Solicitudes en Inicio podía sobrescribir el color y la disposición del indicador Nueva. Se acotó la regla para conservar violeta, punto circular y contraste, con una comprobación de navegador específica.

Las primeras pruebas propias también se adaptaron a los controles reemplazados y a las nuevas solapas. Se corrigieron esperas y selectores que incluían la copia móvil oculta. No se cambió ninguna prueba pública para hacerla pasar.

## Fallos heredados investigados de nuevo

La prueba `tests/unit/security-config.test.ts:12` calcula el hash del script inline leído directamente de `index.html`. El archivo del checkout tiene CRLF. La comprobación local dio:

- CRLF: `M311ili00cJZGurOwBiLNe63SzqRe1JfAp3pPJ4hpbA=`; no aparece en la CSP.
- LF: `OvLeuBfDAfLd2VkFSKWv5eyGJbVmzL+FAdCc3OkmsQY=`; sí aparece en la CSP.

Se confirmó la diferencia normalizando exclusivamente una copia en memoria; no se escribió `index.html`. Resolver el caso requiere acordar normalización/contrato de la prueba en archivos ajenos al Grupo A. La landing, la CSP y la prueba permanecen intactas. No se presenta la suite general como totalmente aprobada ni se afirma una auditoría de seguridad productiva.

Se ejecutó nuevamente el carrusel público: **9/9**. La prueba de acceso `tests/e2e/acceso.spec.ts:148` redirigió correctamente al privado del servidor temporal `http://localhost:5207/#/lab/privado`, pero su aserción exige literalmente 5198. Para hacerla portable habría que derivar la URL esperada del `baseURL` configurado, dentro de esa suite ajena. No se editó autenticación ni la prueba original. El servidor de prueba utiliza Auth simulado y se cierra al terminar.

El probe extraordinario de build de la preview conserva una advertencia heredada de Lightning CSS por `@theme`; sus aserciones pasan. El build habitual es correcto.

## Alcance y límites

Chrome instalado, tamaños emulados y movimiento reducido. No se descargaron navegadores ni agregaron dependencias. No se probó teléfono físico, Safari/Firefox, lector de pantalla ni teclado del sistema. Esos controles requieren hardware; no se sustituyen por la emulación.

Sin migraciones, operaciones de Supabase, autenticación real, transferencias, mensajes a números reales o integración del Grupo C. No hubo push, merge ni deploy. Los archivos protegidos no tienen diferencias frente a `185a73a`.

## Repetir

```powershell
npm.cmd run build
npm.cmd run lint
node --test tests/unit/admin-a.test.ts
npx.cmd playwright test -c playwright.admin.config.ts
node tests/admin/production-check.mjs
npm.cmd test
npx.cmd playwright test -c tests/admin/public-review.config.mjs --grep 'Carrusel de proyectos|redirección segura'
node tests/admin/capture.mjs
```

No escribir archivos observados por Vite mientras corre la suite de navegador. Los traces y salidas de pruebas están en `test-results/`, ignorado por Git. La evidencia versionada está en [revision-3/CAPTURAS.md](revision-3/CAPTURAS.md).
