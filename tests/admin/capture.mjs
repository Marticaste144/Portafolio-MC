import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const root='docs/grupo-a/revision-integral/capturas';
const browser=await chromium.launch({channel:'chrome',headless:true});
const manifest=[];const errors=[];
const modules=['inicio','solicitudes','presupuestos','clientes','proyectos','cobros','infraestructura','estadisticas','configuracion'];
async function capture({route,theme='light',width=1440,height=900,name,folder='escritorio',action,fullPage=true}){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:1});
 await context.addInitScript(t=>localStorage.setItem('mc-theme',t),theme);
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:5206/admin-preview.html#/${route}`);await page.getByRole('heading',{level:1}).waitFor();await page.evaluate(()=>document.fonts.ready);if(action)await action(page);
 const target=`${folder}/${theme==='dark'?'oscuro':'claro'}/${name??route.replaceAll('/','-')}.png`;await mkdir(`${root}/${folder}/${theme==='dark'?'oscuro':'claro'}`,{recursive:true});
 await page.screenshot({path:`${root}/${target}`,fullPage});manifest.push({route,theme,width,height,file:target});console.log(target);await context.close();
}
for(const theme of ['light','dark'])for(const route of modules)await capture({route,theme});
for(const theme of ['light','dark'])for(const route of ['solicitudes/r16','presupuestos/P-0001','presupuestos/nuevo','presupuestos/P-0001/vista-previa','clientes/c1','proyectos/p3','cobros/pay47','infraestructura/res1'])await capture({route,theme,folder:'fichas-y-formularios'});
for(const theme of ['light','dark'])for(const route of modules)await capture({route,theme,width:390,height:844,folder:'movil'});
for(const theme of ['light','dark']){
 await capture({route:'inicio',theme,name:'menu-contraido',action:p=>p.getByRole('button',{name:'Contraer menú lateral'}).click()});
 await capture({route:'inicio',theme,width:390,height:844,name:'menu-lateral',folder:'movil',fullPage:false,action:p=>p.getByRole('button',{name:'Abrir menú de administración'}).click()});
 await capture({route:'cobros',theme,name:'registrar-pago',folder:'fichas-y-formularios',fullPage:false,action:p=>p.getByRole('button',{name:'Registrar pago',exact:true}).click()});
 await capture({route:'configuracion',theme,name:'seguridad',folder:'fichas-y-formularios',action:p=>p.getByRole('tab',{name:'Seguridad',exact:true}).click()});
}
await capture({route:'inicio',theme:'dark',width:1366,height:768,name:'notebook-1366x768',fullPage:false});
await capture({route:'solicitudes/r16',theme:'light',width:360,height:800,folder:'movil',name:'ficha-solicitud-360px'});
await capture({route:'proyectos/nuevo',theme:'light',width:360,height:800,folder:'movil',name:'nuevo-proyecto-360px'});
await capture({route:'clientes?data=worst',theme:'dark',width:360,height:800,folder:'movil',name:'nombres-extremos-360px'});
await writeFile(`${root}/manifest.json`,JSON.stringify(manifest,null,2));
await writeFile('docs/grupo-a/revision-integral/CAPTURAS.md','# Capturas reales del prototipo integral\n\nChrome instalado, capturas reproducibles y datos locales.\n\n'+manifest.map(c=>`- [${c.route} · ${c.theme==='dark'?'oscuro':'claro'} · ${c.width}×${c.height}](capturas/${c.file})`).join('\n')+'\n');
await browser.close();if(errors.length)throw new Error(errors.join('\n'));console.log(`Capturas generadas: ${manifest.length}`);
