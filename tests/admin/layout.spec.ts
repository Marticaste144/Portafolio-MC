import { test, expect, type Page } from '@playwright/test';
const modules=['inicio','solicitudes','presupuestos','clientes','proyectos','cobros','infraestructura','estadisticas','configuracion'];
const details=['solicitudes/r16','solicitudes/nuevo','presupuestos/P-0001','presupuestos/P-0001/vista-previa','presupuestos/nuevo','clientes/c1','clientes/nuevo','proyectos/p1','proyectos/nuevo','cobros/pay47','cobros/nuevo','infraestructura/res1','infraestructura/nuevo'];
async function fit(page:Page,route:string){
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route).toBe(true);
 const clipped=await page.locator('button:visible,.a-stat-value,.a-page-head').evaluateAll(els=>els.filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>({text:el.textContent?.slice(0,70),class:el.className})));
 expect(clipped,route).toEqual([]);
 await expect(page.getByRole('main')).toHaveCount(1);await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
}
for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[768,1024],[390,844],[360,800]])for(const theme of ['light','dark']){
 test(`todas las vistas ${width}x${height} ${theme}`,async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});await page.addInitScript(t=>localStorage.setItem('mc-theme',t),theme);
  const errors:string[]=[];const external:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!new URL(r.url()).hostname.match(/^(localhost|127\.0\.0\.1)$/))external.push(r.url());});
  for(const route of modules){await page.goto(`/admin-preview.html#/${route}`);await expect(page.getByRole('heading',{level:1})).toBeVisible();await fit(page,route);await expect(page.locator('main')).not.toContainText(/El espacio está preparado|Funcionalidad pendiente|Lorem ipsum|Datos de demostración|Escenario ficticio|Sin conexión a servicios reales/);if(width>=1024){const nav=page.getByRole('navigation',{name:'Administración',exact:true});expect(await nav.evaluate(el=>el.scrollHeight<=el.clientHeight+1),'sidebar sin scroll').toBe(true);}}
  expect(errors).toEqual([]);expect(external).toEqual([]);
 });
}
for(const width of [1440,390,360])for(const theme of ['light','dark']){
 test(`fichas y formularios ${width} ${theme}`,async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.addInitScript(t=>localStorage.setItem('mc-theme',t),theme);
  for(const route of details){await page.goto(`/admin-preview.html#/${route}`);await expect(page.getByRole('heading',{level:1})).toBeVisible();await fit(page,route);}
 });
}
test('extremos: nombres, importes y 1000 registros se adaptan sin render masivo',async({page})=>{
 for(const width of [360,1440]){
  await page.setViewportSize({width,height:900});for(const route of ['inicio','clientes','presupuestos','proyectos','cobros','infraestructura','estadisticas']){await page.goto(`/admin-preview.html#/${route}?data=worst`);await expect(page.getByRole('heading',{level:1})).toBeVisible();await fit(page,route);}
 }
 await page.goto('/admin-preview.html#/solicitudes?data=many');await expect(page.locator('.a-table tbody tr')).toHaveCount(7);await expect(page.locator('.p-pagination')).toContainText('142');await page.getByRole('button',{name:'Página siguiente'}).click();await expect(page.locator('.p-pagination')).toContainText('2 de 142');
});
test('teclado, tabs, movimiento reducido y contraste',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/admin-preview.html#/inicio');await expect(page.getByRole('heading',{level:1})).toBeVisible();await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'Saltar al contenido'})).toBeFocused();await page.keyboard.press('Enter');await expect(page.getByRole('main')).toBeFocused();await page.goto('/admin-preview.html#/clientes/c1');const tab=page.getByRole('tab',{name:'General',exact:true});await tab.focus();await page.keyboard.press('ArrowRight');await expect(page.getByRole('tab',{name:'Proyectos',exact:true})).toHaveAttribute('aria-selected','true');await page.getByRole('button',{name:/Notificaciones,/}).click();expect(await page.getByRole('dialog',{name:'Notificaciones',exact:true}).evaluate(el=>parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(.001);
});

test('contraste AA de los textos sobre superficies y fondos en ambos temas',async({page})=>{await page.goto('/admin-preview.html#/inicio');await expect(page.getByRole('heading',{level:1})).toBeVisible();for(const theme of ['light','dark']){const ratios=await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;const style=getComputedStyle(document.documentElement);const rgb=(value:string)=>{const el=document.createElement('span');el.style.color=value;document.body.append(el);const result=getComputedStyle(el).color.match(/[\d.]+/g)!.slice(0,3).map(Number);el.remove();return result;};const luminance=(c:number[])=>c.map(x=>{const v=x/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);return ['--mc-surface','--mc-canvas'].flatMap(bg=>['--mc-fg','--mc-fg-2','--mc-fg-3'].map(fg=>{const a=luminance(rgb(style.getPropertyValue(bg))),b=luminance(rgb(style.getPropertyValue(fg)));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);}));},theme);for(const ratio of ratios)expect(ratio).toBeGreaterThanOrEqual(4.5);}});
