// Easy to use for everyone: zooming in, the keyboard, names for screen readers, contrast, and tags in the PDF.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { hiddenAfterMoves, type Way } from './moved.ts';
import { BASE, chromium, finish, ok, OUT, SITE } from './setup.ts';

const b = await chromium.launch();
const errs: string[] = [];
const open = async (width: number, height: number, colorScheme: 'light' | 'dark' = 'light', reducedMotion: 'reduce' | 'no-preference' = 'no-preference') => {
  const p = await b.newPage({ viewport: { width, height }, colorScheme, reducedMotion });
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE);
  await p.click('#example');
  await p.waitForTimeout(400);
  await p.click('#toast button').catch(() => {});
  return p;
};
const jobs = [
  // ---------- Zoomed in: a window of half or a quarter of the size ----------
  ...[[720, 395], [768, 365], [960, 475], [320, 256]].map(async ([w, h]) => {
    const p = await open(w, h);
    ok(`${w}x${h} phone layout, nothing off the side`, await p.evaluate(() => !!document.querySelector('.narrow') && document.documentElement.scrollWidth <= innerWidth));
    await p.close();
  }),
  // ---------- Keyboard ----------
  ...[[1440, 790], [820, 1180], [390, 844], [360, 740]].flatMap(([w, h]) => ['Tab', 'Shift+Tab'].map(async key => {
    const p = await open(w, h);
    await p.evaluate(() => { scrollTo(0, 0); (document.activeElement as HTMLElement).blur(); });
    const hidden: string[] = [];
    let stops = 0;
    for (let i = 0; i < 175; i++) {
      await p.keyboard.press(key);
      const at = await p.evaluate(async () => {
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const e = document.activeElement, r = e.getBoundingClientRect();
        if (e === document.body) return null;
        for (const x of [0.1, 0.5, 0.9]) for (const y of [0.1, 0.5, 0.9]) if (e.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y))) return '';
        return e.id;
      });
      if (at === null) { if (stops) break; continue; }
      stops++;
      if (at) hidden.push(at);
    }
    ok(`${w} ${key}: ${stops} stops, none hidden ${hidden}`, stops > 30 && !hidden.length);
    await p.close();
  })),
  ...[[1366, 700], [768, 900], [390, 700], [360, 560]].flatMap(([w, h]) => (['reduce', 'no-preference'] as const).map(async motion => {
    const p = await open(w, h, 'light', motion);
    for (const way of (w < 700 ? ['arrows', 'Enter', 'Space'] : ['arrows']) as Way[]) {
      const hidden = await hiddenAfterMoves(p, way);
      ok(`${w} moving an area with ${way}, ${motion}: never behind the bar ${hidden}`, !hidden.length);
    }
    await p.close();
  })),
  (async () => {
    const p = await open(1440, 790, 'dark');
    await p.focus('#item-0-1');
    await p.keyboard.press('Tab');
    const ring = () => p.evaluate(() => getComputedStyle(document.activeElement).outlineColor);
    ok('dark ring on the dots', (await ring()) === 'rgb(90, 64, 48)');
    await p.focus('#style');
    ok('light ring on the dark page', (await ring()) === 'rgb(240, 230, 219)');
    await p.keyboard.press('Enter');
    await p.keyboard.press('ArrowRight');
    ok('dark ring in Style', (await ring()) === 'rgb(90, 64, 48)');
    await p.keyboard.press('Escape');
    await p.focus('.skip');
    await p.keyboard.press('Enter');
    ok('skips the chart', (await p.evaluate(() => document.activeElement.id)) === 'about');
    await p.close();
  })(),
  // ---------- Names ----------
  (async () => {
    const p = await open(1440, 790);
    const name = (s: string) => p.getAttribute(s, 'aria-label');
    ok('names in own words', (await name('.block[data-at="0"]')) === 'Rest & play' && (await name('#item-0-1')) === 'Read a book or magazine, Rest & play');
    await p.fill('#name-0', 'Slow days');
    await p.fill('#prompt-0-1', 'Read');
    ok('names follow', (await name('.block[data-at="0"]')) === 'Slow days' && (await name('#item-0-1')) === 'Read, Slow days' && (await name('#item-1-1')).startsWith('Read, '));
    ok('the twin sounds different', (await name('#name-0')) !== (await name('#name-0-twin')));
    // ---------- PDF ----------
    for (const kind of ['pdf', 'pen']) {
      await p.click('#export');
      const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click(`#export-${kind}`)]);
      const f = `${OUT}access-${kind}.pdf`;
      await d.saveAs(f);
      const tree = execFileSync('pdfinfo', ['-struct-text', f]).toString();
      ok(`${kind} tagged, in English`, /Tagged:\s+yes/.test(execFileSync('pdfinfo', [f]).toString()) && fs.readFileSync(f, 'latin1').includes('/Lang (en)'));
      ok(`${kind} title, areas and words in order`, (tree.match(/^\s*H1/gm) ?? []).length === 1 && (tree.match(/^\s*H2/gm) ?? []).length === 8 && (tree.match(/^\s*Sect/gm) ?? []).length === 8 && /H1[^]*An example[^]*Live with ease[^]*Slow days[^]*People I love/.test(tree));
      ok(`${kind} each area name once`, tree.split('Slow days').length === 2);
    }
    await p.close();
  })(),
  (async () => {
    const p = await open(390, 844);
    ok('button starts with its own words', (await p.getAttribute('#open-0', 'aria-label')) === 'Write in this area: Rest & play' && (await p.textContent('#open-0')) === 'Write in this area');
    await p.close();
  })(),
];
await Promise.all(jobs);

// ---------- Contrast of the hints ----------
const { THEMES } = (await import(pathToFileURL(SITE + 'themes.js').href)) as typeof import('../src/themes.ts');
const parts = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const light = (c: number[]) => c.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (words: string, under: string, opacity: number) => {
  const u = parts(under), [x, y] = [light(parts(words).map((v, i) => v * opacity + u[i] * (1 - opacity))), light(u)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const p = await b.newPage({ viewport: { width: 1440, height: 790 } });
await p.goto(BASE);
await p.focus('#item-0-0');
const pale = (s: string) => p.evaluate(s => Number(getComputedStyle(document.querySelector(s), '::placeholder').opacity), s);
const [item, name, centre] = [await pale('#item-0-0'), await pale('#name-0'), await pale('#centre')];
for (const t of THEMES) {
  const least = Math.min(contrast(t.centre.text, t.centre.light, centre), ...t.areas.flatMap(a => [contrast(a.action, a.light, item), contrast(a.name, a.strong, name)]));
  ok(`${t.id} hints ${least.toFixed(2)}`, least >= 4.5);
}
ok(`no errors ${errs}`, !errs.length);
await finish(b);
