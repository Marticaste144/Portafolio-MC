import { test, expect, type Page } from '@playwright/test';
const root = '/admin-preview.html';
async function home(page: Page, scenario = 'demo') {
  await page.goto(`${root}#/inicio?data=${scenario}`);
  await expect(page.getByRole('heading', { name: 'Tu trabajo, en un lugar.' })).toBeVisible();
  if (!['loading', 'error'].includes(scenario)) await expect(page.getByRole('region', { name: 'Indicadores de diciembre' })).toBeVisible();
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const problems = await page.locator('.a-stat-value, .a-panel-head, .a-topbar').evaluateAll(els => els.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className));
  expect(problems).toEqual([]);
}

test('navegación completa, sección activa, historial y persistencia del menú', async ({ page }) => {
  await home(page);
  const nav = page.getByRole('navigation', { name: 'Administración', exact: true });
  await expect(nav.getByRole('link', { name: 'Inicio', exact: true })).toHaveAttribute('aria-current', 'page');
  for (const label of ['Solicitudes', 'Clientes', 'Proyectos', 'Presupuestos', 'Cobros', 'Gastos', 'Infraestructura', 'Estadísticas', 'Portafolio']) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
    await expect(page.getByText(/Pendiente · Grupo/)).toBeVisible();
    await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
  }
  await page.goBack();
  await expect(nav.getByRole('link', { name: 'Estadísticas', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Contraer menú lateral' }).click();
  await expect(page.locator('.a-app')).toHaveAttribute('data-collapsed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Expandir menú lateral' })).toBeVisible();
  await nav.getByRole('link', { name: 'Clientes', exact: true }).focus();
  await expect(nav.getByRole('link', { name: 'Clientes', exact: true })).toHaveAttribute('data-tooltip', 'Clientes');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Clientes', exact: true })).toBeVisible();
});

test('cambio de tema y preferencia conservada', async ({ page }) => {
  await home(page);
  const old = await page.locator('html').getAttribute('data-theme');
  await page.getByRole('button', { name: /Usar tema/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', old === 'dark' ? 'light' : 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', old === 'dark' ? 'light' : 'dark');
});

test('privacidad oculta dinero, gráfico, títulos y tabla de datos sin usar cero', async ({ page }) => {
  await home(page);
  await expect(page.locator('.a-stat-value').first()).toContainText('ARS 1.280.000');
  await page.getByRole('button', { name: 'Ver datos', exact: true }).click();
  await page.getByRole('button', { name: 'Ocultar importes', exact: true }).click();
  await expect(page.getByText('La evolución está oculta')).toBeVisible();
  await expect(page.getByRole('img', { name: /Ingresos cobrados y gastos/ })).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('1.280.000');
  for (const money of await page.locator('[data-money]').all()) await expect(money).toHaveAccessibleName(/Importe oculto/);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mostrar importes', exact: true })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('1.280.000');
  await page.getByRole('button', { name: 'Mostrar importes', exact: true }).click();
  await expect(page.locator('.a-stat-value').first()).toContainText('ARS 1.280.000');
});

test('monedas separadas en indicadores y evolución, selección con teclado', async ({ page }) => {
  await home(page);
  await page.getByRole('radio', { name: 'ARS', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'USD', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.a-stat-value').first()).toContainText('USD 480');
  await expect(page.locator('.a-stat-value').nth(1)).toContainText('USD 200');
  await expect(page.getByRole('img')).toHaveAccessibleName(/en USD/);
  await page.reload();
  await expect(page.getByRole('radio', { name: 'USD', exact: true })).toHaveAttribute('aria-checked', 'true');
});

test('búsqueda, filtros, orden y detalles son funcionales sobre datos demo', async ({ page }) => {
  await home(page);
  const search = page.getByRole('searchbox', { name: 'Buscar solicitudes de demostración' });
  await search.fill('botanica');
  await expect(page.getByRole('table', { name: 'Solicitudes de demostración' }).getByRole('row')).toHaveCount(2);
  await search.fill('inexistente');
  await expect(page.getByText('No hay solicitudes para mostrar')).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar filtros', exact: true }).click();
  await page.getByRole('button', { name: 'Filtros', exact: true }).click();
  await page.getByLabel('Estado de solicitud').selectOption('contacted');
  await expect(page.locator('.a-table tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Movimiento Pilates', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Detalle de solicitud' })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Registro ficticio');
  await page.keyboard.press('Escape');
  await page.getByLabel('Estado de solicitud').selectOption('all');
  await page.getByRole('button', { name: 'Recibida', exact: true }).click();
  await expect(page.locator('.a-table tbody tr').first()).toContainText('Lima Almacén');
});

test('paginación limita el DOM con 1.000 registros', async ({ page }) => {
  await home(page, 'many');
  await expect(page.locator('.a-table tbody tr')).toHaveCount(4);
  await expect(page.getByRole('navigation', { name: 'Paginación de solicitudes' })).toContainText('1 / 250');
  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page.getByRole('navigation', { name: 'Paginación de solicitudes' })).toContainText('2 / 250');
  await expect(page.locator('.a-table tbody tr')).toHaveCount(4);
});

test('notificaciones: no leídas, lectura individual y global, persistencia, vacío y destino', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: /Notificaciones, 6 sin leer/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Notificaciones', exact: true });
  await expect(dialog.locator('li[data-unread="true"]')).toHaveCount(6);
  await dialog.getByRole('button', { name: 'Marcar como leída', exact: true }).first().click();
  await expect(dialog.locator('li[data-unread="true"]')).toHaveCount(5);
  await dialog.getByRole('button', { name: 'Marcar todas como leídas' }).click();
  await expect(dialog.locator('li[data-unread="true"]')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Solo sin leer' }).click();
  await expect(dialog.getByText('Estás al día')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload();
  await page.getByRole('button', { name: /Notificaciones, 0 sin leer/ }).click();
  await dialog.getByRole('link', { name: 'Ver módulo pendiente' }).first().click();
  await expect(page.getByRole('heading', { name: 'Solicitudes', exact: true })).toBeVisible();
});

test('escenarios vacío, un registro, carga y error recuperable', async ({ page }) => {
  await home(page, 'empty');
  await expect(page.getByText('Todo al día', { exact: true })).toBeVisible();
  await expect(page.getByText('Todavía no hay proyectos')).toBeVisible();
  await page.getByRole('button', { name: /Notificaciones, 0 sin leer/ }).click();
  await expect(page.getByText('Sin notificaciones', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByLabel('Escenario de datos de demostración').selectOption('one');
  await expect(page.getByRole('navigation', { name: 'Paginación de solicitudes' })).toContainText('1 solicitud');
  await page.getByLabel('Escenario de datos de demostración').selectOption('loading');
  await expect(page.getByRole('status', { name: 'Cargando dashboard' })).toHaveAttribute('aria-busy', 'true');
  await page.getByLabel('Escenario de datos de demostración').selectOption('error');
  await expect(page.getByRole('alert')).toContainText('No pudimos cargar el resumen');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('region', { name: 'Indicadores de diciembre' })).toBeVisible();
});

test('accesos rápidos no simulan guardado ni crean registros', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: 'Crear', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Crear presupuesto · pendiente' }).click();
  await expect(page.getByRole('dialog')).toContainText('Funcionalidad pendiente');
  await expect(page.getByRole('dialog')).toContainText('Todavía no se pueden crear ni guardar registros');
  await page.getByRole('button', { name: 'Ver preparación del módulo' }).click();
  await expect(page.getByRole('heading', { name: 'Presupuestos', exact: true })).toBeVisible();
});

test('configuración funcional, perfil y seguridad se identifican pendientes', async ({ page }) => {
  await home(page);
  await page.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Configuración' }).click();
  await page.getByRole('checkbox', { name: /^Vista compacta/ }).check();
  await expect(page.locator('.a-app')).toHaveAttribute('data-dense', 'true');
  await page.getByRole('checkbox', { name: /^Ocultar importes/ }).check();
  await expect(page.getByRole('checkbox', { name: /^Ocultar importes/ })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Nombre profesional' })).toHaveAttribute('readonly');
  await expect(page.getByText('Gestionada por el acceso existente')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /^Vista compacta/ })).toBeChecked();
});

test('componentes: formulario, confirmación, mensaje y panel con teclado', async ({ page }) => {
  await page.goto(`${root}#/componentes`);
  await page.getByLabel('Nombre del negocio').fill('Negocio ficticio');
  await page.getByLabel('Importe', { exact: true }).fill('1234.50');
  await page.getByRole('button', { name: 'Validar ejemplo · sin guardar' }).click();
  await expect(page.getByRole('status')).toContainText('No se guardó información');
  await page.getByRole('button', { name: 'Abrir confirmación' }).click();
  await expect(page.getByRole('dialog', { name: 'Confirmar acción de demostración' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar ejemplo', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Confirmación de ejemplo completada');
  await page.getByRole('button', { name: 'Abrir panel' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Panel de ejemplo' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir panel' })).toBeFocused();
});

test('móvil: menú modal, foco contenido, Escape devuelve foco, navegación activa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await home(page);
  const button = page.getByRole('button', { name: 'Abrir menú de administración' });
  await button.focus(); await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Menú de administración' });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await button.click();
  await dialog.getByRole('link', { name: 'Clientes', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Clientes', exact: true })).toBeVisible();
  await noOverflow(page);
});

test('accesibilidad semántica, campos etiquetados, salto y contraste de textos', async ({ page }) => {
  await home(page);
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Administración', exact: true })).toBeVisible();
  const missing = await page.locator('button:visible').evaluateAll(els => els.filter(el => !el.textContent?.trim() && !el.getAttribute('aria-label')).length);
  expect(missing).toBe(0);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  // Palette audit for body and secondary text on operational surfaces, in both themes.
  for (const theme of ['light', 'dark']) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    const contrast = await page.evaluate(() => {
      const tokens = getComputedStyle(document.documentElement);
      const rgb = (v: string) => { const el = document.createElement('span'); el.style.color = v; document.body.append(el); const c = getComputedStyle(el).color.match(/[\d.]+/g)!.slice(0,3).map(Number); el.remove(); return c; };
      const luminance = (c: number[]) => c.map(x => { const v = x / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s,v,i) => s + v * [.2126,.7152,.0722][i],0);
      const bg = luminance(rgb(tokens.getPropertyValue('--mc-surface')));
      return ['--mc-fg', '--mc-fg-2', '--mc-fg-3'].map(t => { const fg = luminance(rgb(tokens.getPropertyValue(t))); return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05); });
    });
    for (const ratio of contrast) expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
});

test('movimiento reducido y teclado no disparan transiciones administrativas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await home(page);
  await page.getByRole('button', { name: /Notificaciones,/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Notificaciones', exact: true });
  expect(await dialog.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(.001);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Contraer menú lateral' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-admin-keyboard', 'true');
});

test('no se realizan llamadas a servicios reales ni se muestran errores de ejecución', async ({ page }) => {
  const errors: string[] = []; const external: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => { if (!new URL(req.url()).hostname.match(/^(127\.0\.0\.1|localhost)$/)) external.push(req.url()); });
  await home(page);
  await page.getByRole('button', { name: /Notificaciones,/ }).click();
  await page.keyboard.press('Escape');
  await page.getByLabel('Escenario de datos de demostración').selectOption('worst');
  await expect(page.locator('.a-table')).toContainText('Wiśniewska-Kowalczyk');
  expect(external).toEqual([]); expect(errors).toEqual([]);
});

for (const [width, height] of [[320, 740], [390, 844], [768, 1024], [1280, 640], [1440, 900], [1920, 1080]]) {
  for (const theme of ['light', 'dark']) {
    test(`responsive ${width}×${height} ${theme}: demo y extremos sin desbordamiento`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(t => localStorage.setItem('mc-theme', t), theme);
      await home(page); await noOverflow(page);
      await page.getByLabel('Escenario de datos de demostración').selectOption('worst');
      await expect(page.locator('.a-stat-value').first()).toContainText('987.654.321.098,75');
      await noOverflow(page);
      await page.getByRole('button', { name: /Notificaciones,/ }).click();
      await noOverflow(page);
      await page.keyboard.press('Escape');
    });
  }
}

test('texto al 200 % conserva contenido y no desborda', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await home(page, 'worst');
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const theme of ['light', 'dark']) {
  test(`tabla de evolución extrema a 320 px: cifras completas y scroll local, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.addInitScript(t => localStorage.setItem('mc-theme', t), theme);
    await home(page, 'worst');
    await page.getByRole('button', { name: 'Ver datos', exact: true }).click();
    const region = page.getByRole('region', { name: 'Datos del gráfico, desplazamiento horizontal disponible' });
    await expect(region).toBeVisible();
    await expect(region).toContainText('987.654.321.098,75');
    expect(await region.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await region.locator('td').evaluateAll(els => els.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true);
    await region.focus(); await page.keyboard.press('ArrowRight');
    await expect.poll(() => region.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await noOverflow(page);
    await expect(page.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
  });
}
