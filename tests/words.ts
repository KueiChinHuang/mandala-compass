// The size of the words: large enough, in the right order, nothing cut, in boxes that keep their size. Larger words are in the file, and Undo brings them back.
import fs from 'node:fs';
import type { Page } from 'playwright';
import { BASE, chromium, finish, ok } from './setup.ts';

// Newer Chrome on Linux rounds each letter to a whole pixel, so lines get longer than on people's own screens. This turns that off.
const b = await chromium.launch({ args: ['--font-render-hinting=none'] });
const errs: string[] = [];
const open = async (width: number, height: number) => {
  const p = await b.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE);
  await p.click('#example');
  await p.waitForTimeout(400);
  await p.click('#toast button').catch(() => {});
  return p;
};
const larger = async (p: Page) => {
  await p.click('#style');
  await p.click('#words-larger');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
};
// The usual size of each kind of words, the boxes with cut words, and those where a prompt is as large as what is under it
const words = (p: Page) =>
  p.evaluate(() => {
    const size = (t: Element) => parseFloat(getComputedStyle(t).fontSize);
    const usual = (s: string) => {
      const a = [...document.querySelectorAll<HTMLTextAreaElement>(s)].filter(t => t.value).map(size);
      return a.sort((x, y) => x - y)[a.length >> 1];
    };
    const cells = [...document.querySelectorAll('.cell.item')].map(c => [...c.querySelectorAll('textarea')]).filter(([, item]) => item.value);
    return {
      prompt: usual('.prompt'),
      action: usual('.item textarea:not(.prompt)'),
      name: usual('.cell.name textarea'),
      cut: [...document.querySelectorAll<HTMLTextAreaElement>('.cell textarea')].filter(t => t.scrollHeight > t.clientHeight + 1).map(t => t.id),
      wrong: cells.filter(([prompt, item]) => size(prompt) >= size(item)).map(([, item]) => item.id),
      box: Math.round(document.querySelector('.cell.item').getBoundingClientRect().height),
    };
  });

await Promise.all([
  ...([[1920, 950, 17, 12.5, 112], [1440, 790, 16.5, 12.5, 108], [1366, 650, 15.5, 11.5, 102], [820, 1180, 12.5, 9.9, 97]] as const).map(async ([w, h, action, prompt, box]) => {
    const p = await open(w, h);
    const now = await words(p);
    ok(`${w} words ${JSON.stringify(now)}`, now.action >= action && now.prompt >= prompt && now.name > now.action && !now.wrong.length && !now.cut.length && now.box === box);
    await larger(p);
    const more = await words(p);
    ok(`${w} larger ${JSON.stringify(more)}`, more.action > now.action && more.prompt > now.prompt && more.name > more.action && !more.wrong.length && !more.cut.length && more.box > box);
    await p.click('#undo');
    ok(`${w} undo`, (await words(p)).box === box);
    await p.close();
  }),
  (async () => {
    const p = await open(1440, 790);
    await larger(p);
    await p.click('#export');
    const [json] = await Promise.all([p.waitForEvent('download'), p.click('#export-json')]);
    const text = fs.readFileSync(await json.path(), 'utf8');
    await p.reload();
    ok('regular at first', !(await p.locator('.large').count()));
    await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await p.waitForTimeout(300);
    ok('larger again from the file', JSON.parse(text).large === true && (await p.locator('.large').count()) === 1);
    await p.close();
  })(),
]);
ok(`no errors ${errs}`, !errs.length);
await finish(b);
