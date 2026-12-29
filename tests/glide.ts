// Areas and prompts glide when they trade places: from the other's place to their own, without holding anything up, and not at all with less motion.
import { BASE, chromium, finish, ok } from './setup.ts';
import type { Page } from 'playwright';

const b = await chromium.launch();
const open = async (width: number, height: number, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') => {
  const p = await (await b.newContext({ viewport: { width, height }, reducedMotion })).newPage();
  p.setDefaultTimeout(8000);
  await p.goto(BASE);
  return p;
};
// Does something, and says right after it where the gliding boxes start and end
const after = (p: Page, what: { click?: string; key?: string; on?: string }) =>
  p.evaluate(async ({ click, key, on }) => {
    const places = (q: string) => [...document.querySelectorAll(q)].map(n => n.getBoundingClientRect()).map(r => `${Math.round(r.left)},${Math.round(r.top)}`);
    if (click) document.querySelector<HTMLElement>(click)!.click();
    if (on) {
      document.querySelector<HTMLElement>(on)!.focus();
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: key!, bubbles: true, cancelable: true }));
    }
    await null;
    const moving = document.getAnimations().filter(a => a.effect instanceof KeyframeEffect && a.effect.getKeyframes().some(k => 'transform' in k));
    const boxes = moving.map(a => (a.effect as KeyframeEffect).target as HTMLElement);
    const at = (n: HTMLElement) => {
      const r = n.getBoundingClientRect();
      return `${Math.round(r.left)},${Math.round(r.top)}`;
    };
    moving.forEach(a => {
      a.pause();
      a.currentTime = 0;
    });
    const start = boxes.map(at);
    moving.forEach(a => a.finish());
    return { kinds: boxes.map(n => n.classList[0]), start, end: boxes.map(at), focus: document.activeElement!.id, left: places('.pop').length };
  }, what);
// Pairs of boxes start where the other one ends
const crossed = ({ start, end }: { start: string[]; end: string[] }) => start.length > 0 && start.every((s, i) => s === end[i ^ 1] && s !== end[i]);

for (const [w, h] of [[1366, 900], [768, 1024]] as const) {
  const p = await open(w, h);
  await p.fill('#name-0', 'Rest');
  await p.fill('#name-1', 'Friends');
  await p.click('#name-0');
  await p.click('#grip-0-name');
  const pop = await p.locator('.pop').boundingBox();
  const r = await after(p, { click: '#pop-1' });
  ok(`${w} the area and its twin beside the centre trade places`, crossed(r) && r.kinds.join() === 'block,block,cell,cell');
  ok(`${w} the buttons follow at once`, r.focus === 'pop-1' && r.left === 1 && (await p.locator('.pop').boundingBox())!.x > pop!.x + 50);
  ok(`${w} the words are in their new place`, (await p.inputValue('#name-1')) === 'Rest' && (await p.inputValue('#name-0')) === 'Friends');
  await p.keyboard.press('Escape');
  const k = await after(p, { on: '#grip-1-name', key: 'ArrowRight' });
  ok(`${w} the arrow keys too, and the focus goes along`, crossed(k) && k.focus === 'grip-2-name');
  await p.click('#undo');
  ok(`${w} undo in the middle of it`, (await p.inputValue('#name-1')) === 'Rest');
  await p.click('#item-0-0');
  const s = await after(p, { on: '#grip-0-0', key: 'ArrowRight' });
  ok(`${w} a prompt glides in all 8 areas`, crossed(s) && s.start.length === 16 && s.focus === 'grip-0-1');
  await p.click('#name-0');
  await p.click('#shape-open');
  await p.click('#item-1-0');
  ok(`${w} and not in an open box`, (await after(p, { on: '#grip-1-0', key: 'ArrowRight' })).start.length === 14);
}
{
  const p = await open(1366, 900);
  await p.fill('#name-0', 'Rest');
  await p.locator('#grip-0-name').hover();
  await p.mouse.down();
  const t = (await p.locator('#name-2').boundingBox())!;
  await p.mouse.move(t.x + 20, t.y + 20, { steps: 6 });
  await p.mouse.up();
  const running = await p.evaluate(() => document.getAnimations().length);
  await p.waitForTimeout(600);
  ok('dragging, and nothing keeps moving', running >= 4 && (await p.evaluate(() => document.getAnimations().length)) === 0 && (await p.inputValue('#name-2')) === 'Rest');
}
{
  const p = await open(390, 800);
  const r = await after(p, { click: '#go-0-name-1' });
  ok('the list on a phone', crossed(r) && r.kinds.join() === 'card,card' && r.focus === 'go-1-name-1');
  await p.click('.tabs button:nth-child(2)');
  const s = await after(p, { click: '#go-null-0-1' });
  ok('the prompts on a phone', crossed(s) && s.kinds.join() === 'card,card' && s.focus === 'go-null-1-1');
}
{
  const p = await open(1366, 900, 'reduce');
  await p.fill('#name-0', 'Rest');
  const r = await after(p, { on: '#grip-0-name', key: 'ArrowRight' });
  ok('still for people who turn motion off', r.start.length === 0 && (await p.inputValue('#name-1')) === 'Rest');
  await p.click('#item-0-0');
  ok('prompts too', (await after(p, { on: '#grip-0-0', key: 'ArrowRight' })).start.length === 0);
}
await finish(b);
