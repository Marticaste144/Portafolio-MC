import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://127.0.0.1:5206/admin-preview.html#/inicio?data=worst');
await page.getByRole('region', { name: 'Indicadores del mes' }).waitFor();
await page.evaluate(() => document.documentElement.style.zoom = '2');
console.log(await page.evaluate(() => ({ width:innerWidth, doc:document.documentElement.scrollWidth, outside: [...document.querySelectorAll('.a-main *, .a-topbar *, .a-review-tools')].filter(el => {const r=el.getBoundingClientRect(); return r.width && r.right>innerWidth+1; }).map(el => ({tag:el.tagName,class:el.className,text:el.textContent.slice(0,50),width:el.getBoundingClientRect().width})).slice(0,15) })));
await page.screenshot({ path: 'docs/grupo-a/revision-integral/zoom-200.png', fullPage:true });
await browser.close();
