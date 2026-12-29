// The size of the words: large enough, in the right order, nothing cut, in boxes of the right size.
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
      centre: size(document.querySelector('.cell.centre textarea')),
      cut: [...document.querySelectorAll<HTMLTextAreaElement>('.cell textarea')].filter(t => t.scrollHeight > t.clientHeight + 1).map(t => t.id),
      wrong: cells.filter(([prompt, item]) => size(prompt) >= size(item)).map(([, item]) => item.id),
      box: Math.round(document.querySelector('.cell.item').getBoundingClientRect().height),
    };
  });

await Promise.all(([[1920, 950, 18.9, 14, 160], [1440, 790, 18, 13.5, 154], [1366, 650, 17, 12.5, 145], [820, 1180, 14, 11.2, 137]] as const).map(async ([w, h, action, prompt, box]) => {
  const p = await open(w, h);
  const now = await words(p);
  ok(`${w} words ${JSON.stringify(now)}`, now.action >= action && now.prompt >= prompt && now.name > now.action && now.centre >= now.name && !now.wrong.length && !now.cut.length && now.box === box);
  await p.close();
}));
ok(`no errors ${errs}`, !errs.length);
await finish(b);
