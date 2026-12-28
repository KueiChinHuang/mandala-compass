// Makes the PNG icons in site/icons/ from icon.svg. Run it after changing the drawing: node tools/icons.ts
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const DIR = path.join(import.meta.dirname, '../site/icons/');
const drawing = `data:image/svg+xml;base64,${fs.readFileSync(DIR + 'icon.svg').toString('base64')}`;
const browser = await chromium.launch(),
  page = await browser.newPage();
// The home screen icon fills its square, because iPhones and iPads round the corners themselves.
for (const [file, size, inner, background] of [
  ['icon-32.png', 32, 32, 'transparent'],
  ['home-screen.png', 180, 144, '#5A4030'],
] as const) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0;height:100vh;display:grid;place-items:center;background:${background}"><img src="${drawing}" width="${inner}" height="${inner}">`,
  );
  await page.screenshot({ path: DIR + file, omitBackground: true });
}
await browser.close();
