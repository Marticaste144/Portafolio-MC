import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  if (process.argv.includes('--mp4')) await page.route(/\.webm(\?|$)/, (route) => route.abort());
  page.on('requestfailed', (request) => console.log('Request failed:', request.url(), request.failure()?.errorText));
  await page.goto('http://127.0.0.1:5210/#/lab#proyectos');
  await page.evaluate(() => document.fonts.ready);
  console.log('Fonts:', await page.evaluate(() => [...document.fonts].map((font) => ({ family: font.family, status: font.status }))));
  const card = page.getByRole('button', { name: 'Ver Graan Studio', exact: true });
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForTimeout(1000);
  console.log('Detail fonts:', await page.evaluate(async () => {
    await document.fonts.ready;
    return { heading: getComputedStyle(document.querySelector('#detalle-titulo')).fontFamily,
      loaded: [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family) };
  }));
  await page.getByRole('button', { name: 'Recorrido escritorio', exact: true }).click();
  await page.waitForTimeout(2000);
  console.log('Video count:', await page.locator('video').count());
  console.log('Viewer:', await page.locator('.project-video').innerText());
  if (await page.locator('video').count()) console.log('Video:', await page.locator('video').evaluate((video) => ({ ready: video.readyState, time: video.currentTime, paused: video.paused, src: video.currentSrc, error: video.error?.message })));
} finally {
  await browser.close();
}
