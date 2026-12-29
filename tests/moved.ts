// Moves an area all the way there and back with one key, and lists the places where what has the focus is behind the bar
import type { Page } from 'playwright';

const WAYS = {
  arrows: { start: '#grip-0-name', keys: ['ArrowDown', 'ArrowUp'] }, // on the dots
  Enter: { start: '#go-0-name-1', keys: ['Enter', 'Enter'] }, // on the arrow buttons in the list on a phone
  Space: { start: '#go-0-name-1', keys: ['Space', 'Space'] },
};
export type Way = keyof typeof WAYS;

export async function hiddenAfterMoves(p: Page, way: Way): Promise<string[]> {
  const { start, keys } = WAYS[way], hidden: string[] = [];
  if (await p.locator('.wide').count()) await p.focus('#name-0'); // on the chart, only the selected area shows its dots
  await p.focus(start);
  for (const [i, key] of keys.entries()) {
    if (i && way !== 'arrows') await p.focus('#go-7-name--1');
    for (let n = 0; n < 6; n++) {
      await p.keyboard.press(key!);
      const at = await p.evaluate(async () => {
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        await Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))); // where it ends up
        const e = document.activeElement!, r = e.getBoundingClientRect();
        const seen = [0.1, 0.5, 0.9].every(y => e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y)));
        return seen ? '' : e.id || e.tagName;
      });
      if (at) hidden.push(at);
    }
  }
  return hidden;
}
