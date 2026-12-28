// Every theme: readable text, the same words and places, undo, and the same colours in the PDF, SVG, PNG and JSON.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { BASE, chromium, finish, ok, OUT, SAMPLE, SITE } from './setup.ts';

const S = JSON.stringify(SAMPLE);
// Earthy's own tones were chosen first and are kept as they were (4.4).
const lum = (c: string) =>
  [1, 3, 5]
    .map(i => parseInt(c.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const con = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const css = (h: string) => `rgb(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
const { THEMES } = (await import(pathToFileURL(SITE + 'themes.js').href)) as typeof import('../src/themes.ts'); // the built one
const b = await chromium.launch();
ok('8 themes, own ids', new Set(THEMES.map(t => t.id)).size === 8);
for (const t of THEMES) {
  const actions = Math.min(...t.areas.map(a => con(a.light, a.action))),
    prompts = Math.min(...t.areas.map(a => con(a.light, a.prompt)));
  ok(
    `${t.id} actions ${actions.toFixed(1)} stand out from prompts ${prompts.toFixed(1)}`,
    actions >= 9 && prompts >= 4.5 && t.areas.every(a => con(a.light, a.action) > con(a.light, a.prompt) * 1.5),
  );
  const low = Math.min(
    con(t.centre.light, t.centre.text),
    con('#FFFFFF', t.centre.text),
    ...t.areas.flatMap(a => [con(a.strong, a.text), con(a.light, a.text), con(a.mark ?? a.strong, a.text)]),
  );
  ok(`${t.id} lowest contrast ${low.toFixed(1)}`, low >= (t.id === 'earthy' ? 4.35 : 4.5));
}
await Promise.all(
  [
    [1366, 900],
    [768, 1024],
    [360, 740],
  ].map(async ([w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, acceptDownloads: true });
    p.setDefaultTimeout(8000);
    const errs: string[] = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE);
    await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(S) });
    await p.waitForTimeout(300);
    await p.click('#toast button');
    const dl = async (id: string) => {
      await p.click('#export');
      const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click(id)]);
      return d.path();
    };
    const y = await p.evaluate(() => document.querySelector('.chart').getBoundingClientRect().top + scrollY);
    await p.click('#style');
    ok(
      w + ' menu inside the screen',
      await p.evaluate(() => {
        const r = document.querySelector('.styles').getBoundingClientRect();
        const s = document.querySelector('.chart').getBoundingClientRect();
        return (
          r.left >= 0 &&
          r.right <= innerWidth &&
          (innerWidth >= 700 || (r.top >= s.bottom && r.bottom <= document.querySelector('.bar').getBoundingClientRect().top))
        );
      }),
    );
    await p.screenshot({ path: `${OUT}th-${w}-menu.png` });
    for (const t of THEMES) {
      await p.click('#theme-' + t.id);
      const got = await p.evaluate(() => {
        const g = (n: Element) => getComputedStyle(n).backgroundColor;
        return {
          names: [...document.querySelectorAll('.block:not([data-kind]):not([id^=see-]) .name, #see-centre .name')].map(g),
          centre: g(document.querySelector('.cell.centre')),
          y: document.querySelector('.chart').getBoundingClientRect().top + scrollY,
          sheet: g(document.querySelector('.sheet')),
          body: g(document.body),
          on: document.querySelectorAll('[id^=theme-][aria-pressed=true]').length,
        };
      });
      ok(
        `${w} ${t.id} on the chart`,
        JSON.stringify(got.names) === JSON.stringify(t.areas.map(a => css(a.strong))) &&
          got.centre === css(t.centre.light) &&
          got.y === y &&
          got.sheet === 'rgb(255, 255, 255)' &&
          got.body === 'rgb(239, 232, 223)' &&
          got.on === 1,
      );
      await p.screenshot({ path: `${OUT}th-${w}-${t.id}.png` });
      if (w === 1366) {
        await p.keyboard.press('Escape');
        const j = JSON.parse(fs.readFileSync(await dl('#export-json'), 'utf8'));
        ok(t.id + ' json', j.theme === t.id && JSON.stringify({ ...j, theme: 'earthy' }) === S);
        const svg = fs.readFileSync(await dl('#export-svg'), 'utf8');
        const want = [t.centre.light, ...t.areas.flatMap(a => [a.strong, a.light, a.edge].filter(Boolean))];
        const other = THEMES.flatMap(o => o.areas.map(a => a.strong)).filter(c => !want.includes(c) && c !== '#FFFFFF');
        // The words' own colours, in each area that has such words
        const words = t.areas.flatMap((a, i) => [...(SAMPLE.areas[i].name ? [a.name] : []), ...(SAMPLE.areas[i].free ? [] : [a.prompt])]);
        ok(t.id + ' svg', [...want, ...words, t.areas[0].action].every(c => svg.includes(c)) && !other.some(c => svg.includes(c)));
        if (['paper', 'rose', 'sea'].includes(t.id)) {
          for (const [k, x] of [
            ['pdf', 'pdf'],
            ['png', 'png'],
          ])
            fs.copyFileSync(await dl('#export-' + k), `${OUT}th-${t.id}.${x}`);
          ok(
            t.id + ' pdf text',
            execFileSync('pdftotext', [`${OUT}th-${t.id}.pdf`, '-'])
              .toString()
              .includes('Office hours'),
          );
        }
        await p.click('#style');
      }
    }
    await p.waitForTimeout(1300);
    await p.click('#theme-rose');
    await p.waitForTimeout(1300);
    await p.click('#theme-sky');
    await p.keyboard.press('Escape');
    ok(w + ' focus back', (await p.evaluate(() => document.activeElement.id)) === 'style' && !(await p.locator('.styles').count()));
    const c = () => p.evaluate(() => getComputedStyle(document.querySelector('.cell.centre')).backgroundColor);
    await p.click('#undo');
    ok(w + ' undo', (await c()) === css('#D2939C'));
    await p.click('#redo');
    ok(w + ' redo', (await c()) === css('#86ACC8'));
    if (w >= 700) {
      await p.click('#item-1-0');
      await p.click('#larger');
      ok(w + ' also in larger view', await p.isVisible('#style'));
      await p.screenshot({ path: `${OUT}th-${w}-larger.png` });
      await p.click('#back');
    }
    await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(S.replace('"earthy"', '"no-such-theme"')) });
    await p.click('#ask-yes');
    await p.waitForTimeout(200);
    ok(w + ' unknown theme opens in Earthy', (await c()) === css('#FBF6EF'));
    await p.click('#style');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter');
    ok(w + ' keyboard', (await c()) === css('#F5F9FA'));
    ok(w + ' no errors ' + errs, !errs.length);
    await p.close();
  }),
);
await finish(b);
