/* eslint-disable no-unused-expressions -- el archivo es una sola función que recibe `page` (formato del runner de Playwright) */
// Recorridos críticos de la nueva versión. Se ejecuta con Playwright
// (MCP browser_run_code o cualquier runner que entregue `page`).
// Devuelve la lista de comprobaciones con su resultado.
async (page) => {
  const BASE = 'http://localhost:5199/';
  const results = [];
  const ok = (name, cond, detail = '') => results.push(`${cond ? 'OK ' : 'FALLA'} ${name}${detail ? ` (${detail})` : ''}`);
  const wait = (ms) => page.waitForTimeout(ms);
  try {
  // Con la ventana tapada Chrome deja de pintar cuadros y nada animado avanza
  await page.bringToFront();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await page.goto(BASE + '#/lab');
  await page.evaluate(() => { localStorage.setItem('mc-theme', 'light'); localStorage.removeItem('mc-ambient-paused'); });
  await page.reload();
  await wait(900);

  // 1. Navegación interna: scroll en la misma página, sin cambiar de vista
  const before = page.url();
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Proyectos' }).click();
  await wait(1200);
  const pos = await page.evaluate(() => ({ y: scrollY, top: Math.round(document.getElementById('proyectos').getBoundingClientRect().top), hash: location.hash, pages: history.length }));
  ok('Header → Proyectos hace scroll dentro de la landing', pos.y > 500 && Math.abs(pos.top) < 120, `top ${pos.top}px`);
  ok('La dirección refleja la sección sin sumar historial', pos.hash === '#/lab#proyectos');
  ok('Sigue en la misma página', before.split('#')[0] === page.url().split('#')[0]);
  const active = await page.getByRole('navigation', { name: 'Secciones' }).locator('[aria-current="true"]').textContent();
  ok('Indicador de sección activa', active?.trim() === 'Proyectos', active ?? '');
  ok('Foco en la sección para teclado', await page.evaluate(() => document.activeElement?.id === 'proyectos'));

  // 2. CTA del header solo cuando no hay otro igual a la vista
  await page.evaluate(() => scrollTo(0, 0));
  await wait(700);
  const ctaTop = await page.locator('header').getByRole('link', { name: 'Pedir presupuesto' }).count();
  ok('En el hero no se duplica «Pedir presupuesto»', ctaTop === 0);
  await page.evaluate(() => document.getElementById('servicios').scrollIntoView());
  await wait(700);
  ok('Al bajar aparece en el header', (await page.locator('header').getByRole('link', { name: 'Pedir presupuesto' }).count()) === 1);

  // 3. Proyectos: abrir, cerrar y volver a la misma posición
  await page.evaluate(() => document.getElementById('proyectos').scrollIntoView());
  await wait(500);
  // Playwright desplaza la tarjeta a la vista antes de hacer clic: la posición se toma después
  const tile = page.getByRole('button', { name: /^Ver MUV/ });
  await tile.scrollIntoViewIfNeeded();
  await wait(300);
  const y0 = await page.evaluate(() => scrollY);
  await tile.click();
  await wait(1200);
  ok('Detalle abierto en la misma página', (await page.getByRole('dialog').count()) === 1 && page.url().includes('#/lab'));
  ok('Foco en el título del detalle', await page.evaluate(() => document.activeElement?.id === 'detalle-titulo'));
  const frontal = await page.evaluate(() => {
    const d = document.querySelector('[role=dialog]');
    const laptop = d.querySelector('[style*="16 / 10.6"]').getBoundingClientRect();
    const phone = d.querySelector('[style*="390 / 844"]').getBoundingClientRect();
    return { gap: Math.round(phone.left - laptop.right) };
  });
  ok('El celular no tapa la pantalla de la computadora', frontal.gap > 0, `separación ${frontal.gap}px`);
  await page.keyboard.press('Escape');
  await wait(1000);
  const y1 = await page.evaluate(() => scrollY);
  ok('Al cerrar vuelve a la galería en la misma posición', Math.abs(y1 - y0) < 2, `${y0} → ${y1}`);
  ok('El foco vuelve a la tarjeta', await page.evaluate(() => document.activeElement?.getAttribute('aria-label')?.startsWith('Ver MUV')));

  // 4. Tema: cambio y persistencia
  await page.getByRole('switch', { name: 'Tema oscuro' }).first().click();
  await wait(900);
  ok('Cambio a tema oscuro', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await page.reload();
  await wait(600);
  ok('El tema persiste al recargar', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');

  // 5. Escena: movimiento autónomo que no depende del cursor
  await page.evaluate(() => scrollTo(0, 0));
  await wait(400);
  const rig = async () => {
    await page.waitForSelector('.scene-rig');
    return page.evaluate(() => getComputedStyle(document.querySelector('.scene-rig')).transform);
  };
  const t1 = await rig();
  await wait(700);
  const t2 = await rig();
  ok('La escena se mueve sola', t1 !== t2);
  const box = await page.locator('.hero-scene').boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.move(box.x + box.width - 10, box.y + box.height - 10, { steps: 8 });
  const t3 = await rig();
  await wait(500);
  ok('Con el cursor encima sigue moviéndose igual', t3 !== (await rig()));
  await page.getByRole('button', { name: 'Pausar movimiento' }).click();
  await wait(200);
  const p1 = await rig();
  await wait(600);
  ok('El botón de pausa detiene el movimiento', p1 === (await rig()));
  await page.getByRole('button', { name: 'Reanudar movimiento' }).click();

  // 6. Cotizador: selección múltiple, exclusividad, edición desde el resumen
  await page.goto(BASE + '#/lab/cotizador');
  await wait(900);
  const card = (name) => page.locator('label.choice', { hasText: name });
  await card('Página web').click();
  await card('Sistema de gestión').click();
  ok('Selección múltiple', (await page.locator('label.choice input:checked').count()) === 2);
  await card('Todavía no sé').click();
  ok('«Todavía no sé» quita las demás', (await page.locator('label.choice input:checked').count()) === 1);
  await card('Página web').click();
  await card('Sistema de gestión').click();
  ok('Elegir otra quita «Todavía no sé»', !(await card('Todavía no sé').locator('input').isChecked()));
  const cont = page.getByRole('button', { name: 'Continuar' });
  ok('«Continuar» a la vista sin hacer scroll', await cont.isVisible() && (await cont.boundingBox()).y + 40 < 900);
  await cont.click(); await wait(600);
  await page.locator('label.choice', { hasText: 'Salud y consultorios' }).click();
  await cont.click(); await wait(600);
  const fx = await page.locator('label.choice .font-medium').allTextContents();
  ok('Funciones sin duplicados para varias soluciones', new Set(fx).size === fx.length, `${fx.length} funciones`);
  await card('Turnos y agenda').click();
  await card('Galería de trabajos').click();
  await cont.click(); await wait(600);
  await page.getByLabel('Nombre', { exact: true }).fill('Ana Demo');
  await page.getByLabel('Número de WhatsApp').fill('11 2345 6789');
  await cont.click(); await wait(700);
  ok('Llega al resumen', (await page.locator('h1').textContent()) === 'Revisá tu solicitud');

  // Editar rubro → Continuar vuelve directo al resumen
  await page.getByRole('button', { name: 'Editar rubro' }).click(); await wait(600);
  ok('Editar lleva al paso del rubro con la respuesta conservada', await page.locator('label.choice', { hasText: 'Salud y consultorios' }).locator('input').isChecked());
  await page.locator('label.choice', { hasText: 'Educación' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click(); await wait(700);
  const summary = await page.locator('dl').textContent();
  ok('Continuar vuelve directo al resumen con el cambio', (await page.locator('h1').textContent()) === 'Revisá tu solicitud' && summary.includes('Educación'));

  // Editar contacto → resumen
  await page.getByRole('button', { name: 'Editar contacto' }).click(); await wait(600);
  ok('Contacto conservado al editar', (await page.getByLabel('Nombre', { exact: true }).inputValue()) === 'Ana Demo');
  await page.getByRole('button', { name: 'Continuar' }).click(); await wait(700);
  ok('Contacto: vuelve al resumen', (await page.locator('h1').textContent()) === 'Revisá tu solicitud');

  // Editar funciones → resumen
  await page.getByRole('button', { name: 'Editar funciones' }).click(); await wait(600);
  await card('Formulario de contacto').click();
  await page.getByRole('button', { name: 'Continuar' }).click(); await wait(700);
  ok('Funciones: vuelve al resumen con el cambio', (await page.locator('dl').textContent()).includes('Formulario de contacto'));

  // Editar solución quitando «Página web» invalida galería y formulario → solo paso de funciones
  await page.getByRole('button', { name: 'Editar solución' }).click(); await wait(600);
  await card('Página web').click();
  await page.getByRole('button', { name: 'Continuar' }).click(); await wait(700);
  const h = await page.locator('h1').textContent();
  const warn = await page.getByRole('status').textContent().catch(() => '');
  ok('Cambio que invalida funciones lleva solo a Funciones', h === '¿Qué debería poder hacer?' && warn.includes('Galería de trabajos'), warn.slice(0, 90));
  await page.getByRole('button', { name: 'Continuar' }).click(); await wait(700);
  const s2 = await page.locator('dl').textContent();
  ok('…y de ahí directo al resumen, sin las funciones inválidas', !s2.includes('Galería') && s2.includes('Turnos y agenda'));

  // Cancelar cambios restaura
  await page.getByRole('button', { name: 'Editar rubro' }).click(); await wait(600);
  await page.locator('label.choice', { hasText: 'Comercio' }).click();
  await page.getByRole('button', { name: 'Cancelar cambios' }).click(); await wait(700);
  ok('Cancelar cambios restaura la respuesta anterior', (await page.locator('dl').textContent()).includes('Educación'));

  // 7. Movimiento reducido: escena quieta y sin botón de pausa
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(BASE + '#/lab');
  await wait(900);
  const r1 = await rig(); await wait(700);
  ok('Movimiento reducido: la escena queda quieta', r1 === (await rig()));
  ok('Movimiento reducido: sin control de pausa innecesario', (await page.getByRole('button', { name: /movimiento/ }).count()) === 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // 8. Teclado: orden de tabulación del header
  await page.evaluate(() => { localStorage.setItem('mc-theme', 'light'); document.activeElement?.blur(); scrollTo(0, 0); });
  await page.reload(); await wait(800);
  const order = [];
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '').trim().slice(0, 24)));
  }
  ok('Orden de tabulación lógico', order[0] === 'Saltar al contenido' && order[1].startsWith('MC') && order[2] === 'Servicios', order.join(' › '));

  } catch (e) {
    results.push(`ERROR ${String(e).split('\n')[0]}`);
  }
  return results;
}
