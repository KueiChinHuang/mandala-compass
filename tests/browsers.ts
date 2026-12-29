// The main steps in another browser: npm test -- firefox webkit. WebKit is the engine in Safari.
// Install them first with npx playwright install firefox webkit.
import fs from 'node:fs';
import { chromium, firefox, webkit, type BrowserType, type Page } from 'playwright';
import { hiddenAfterMoves } from './moved.ts';
import { BASE, finish, ok, OUT, SAMPLE } from './setup.ts';

const BROWSERS: Record<string, BrowserType> = { chromium, firefox, webkit };
const S = JSON.stringify(SAMPLE);

async function download(p: Page, id: string, as: string): Promise<Buffer> {
  await p.click('#export');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(`#export-${id}`)]);
  await d.saveAs(as);
  return fs.readFileSync(as);
}

for (const name of process.argv.slice(2)) {
  const browser = await BROWSERS[name]!.launch();
  console.log(name, browser.version());
  const p = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
  const errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const check = (what: string, passed: boolean) => ok(`${name}: ${what}`, passed);
  await p.goto(BASE);

  await p.click('#name-0');
  await p.keyboard.type('Rest');
  check('a name shows in both places', (await p.inputValue('#name-0-twin')) === 'Rest');
  await p.click('#item-0-0');
  await p.keyboard.type('Nap');
  await p.hover('#grip-0-0');
  await p.mouse.down();
  await p.hover('#item-0-3');
  await p.mouse.up();
  check('dragging', (await p.inputValue('#item-0-3')) === 'Nap');
  await p.click('#undo');
  check('undo', (await p.inputValue('#item-0-0')) === 'Nap');
  await p.click('#redo');
  await p.click('#name-0');
  await p.click('#shape-open');
  await p.click('#free-0');
  await p.keyboard.type('hi');
  await p.click('#shape-boxes');
  check('one open box keeps the actions', (await p.inputValue('#item-0-3')) === 'Nap');

  await p.setInputFiles('#file', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(S) });
  await p.click('#ask-yes');
  await p.waitForSelector('#toast:not([hidden])');
  check('opening a file', (await p.inputValue('#name-1')) === '學習與成長');
  check('the saved file is the same', JSON.stringify(JSON.parse(String(await download(p, 'json', `${OUT}${name}.json`)))) === S);
  check('PDF', (await download(p, 'pdf', `${OUT}${name}.pdf`)).subarray(0, 5).toString() === '%PDF-');
  check('SVG', String(await download(p, 'svg', `${OUT}${name}.svg`)).startsWith('<svg'));
  check('PNG', (await download(p, 'png', `${OUT}${name}.png`)).subarray(1, 4).toString() === 'PNG');

  await p.setViewportSize({ width: 390, height: 700 });
  await p.waitForSelector('.narrow');
  if (await p.locator('#toast').isVisible()) await p.click('#toast button');
  const hidden = await hiddenAfterMoves(p, 'arrows');
  check(`moving with the arrow keys, never behind the bar ${hidden}`, !hidden.length);
  await p.goto(BASE);
  await p.setInputFiles('#file', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(S) });
  await p.setViewportSize({ width: 390, height: 800 });
  await p.click('#open-1');
  await p.fill('#item-1-0', 'on a phone');
  check('phone layout', (await p.locator('#see-1').textContent())!.includes('on a phone'));
  check(`no errors ${errors}`, !errors.length);
  await p.screenshot({ path: `${OUT}${name}-phone.png` }); // last: in WebKit, Playwright adds a style of its own for it, which the page's rules refuse
  await finish(browser);
}
