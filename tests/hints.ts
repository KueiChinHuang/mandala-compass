// The hint under a blank prompt: whole at every size and lettering, moves with it, stops when a prompt is added, never in a download. The starting prompts fit too.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { en } from '../src/words/en.ts';
import { BASE, chromium, finish, ok, OUT, SAMPLE } from './setup.ts';

const HINT = 'one small step you’d love to take';
const ONE_BLANK = JSON.stringify({ ...SAMPLE, title: '', centre: '', prompts: [...en.startPrompts.slice(0, 7), ''], areas: SAMPLE.areas.map(() => ({ name: '', free: false, freeText: '', items: Array(8).fill('') })) });
const b = await chromium.launch();
await Promise.all(
  [
    [1500, 900],
    [1366, 900],
    [1024, 768],
    [1000, 800],
    [820, 1180],
    [768, 1024],
    [700, 900],
    [360, 740],
    [320, 568],
  ].map(async ([w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.setDefaultTimeout(8000);
    const errs: string[] = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE);
    await p.waitForTimeout(400);
    const wide = w >= 700;
    if (wide) {
      const cut = await p.evaluate(() => [...document.querySelectorAll('.cell.item .prompt')].filter(t => t.scrollHeight > t.clientHeight + 1).map(t => t.id));
      ok(`${w} starting prompts whole ${cut}`, !cut.length);
    }
    // Every starting prompt has words, so this opens a page with a blank last one
    await p.setInputFiles('#file', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(ONE_BLANK) });
    await p.click('#toast button');
    if (!wide) {
      await p.click('#open-0');
      await p.waitForTimeout(200);
    }
    const cut = () =>
      p.evaluate(() =>
        [...document.querySelectorAll<HTMLTextAreaElement>('[id^=item-]')]
          .filter(t => t.placeholder && t.scrollHeight > t.clientHeight + 1)
          .map(t => t.id + ' ' + t.scrollHeight + '>' + t.clientHeight),
      );
    const size = () =>
      p.evaluate(() =>
        Math.min(...[...document.querySelectorAll<HTMLTextAreaElement>('[id^=item-]')].map(t => parseFloat(getComputedStyle(t, '::placeholder').fontSize))),
      );
    for (const l of wide ? ['clean', 'soft', 'airy', 'bookish', 'storybook', 'elegant', 'handwritten', 'journal'] : ['clean']) {
      if (l !== 'clean') {
        await p.click('#style');
        await p.click('#lettering-' + l);
        await p.keyboard.press('Escape');
        await p.waitForTimeout(300);
      }
      const c = await cut();
      const sm = await size();
      ok(
        `${w} ${l} hints whole, smallest ${sm}px, ${await p.locator('[data-hint]').count()} as notes ${c.slice(0, 2)}`,
        !c.length && ((await p.locator('[data-hint]').count()) === 8 || sm >= 10.9),
      );
    }
    const ph = (k: number) =>
      p.evaluate(k => {
        const t = document.querySelector<HTMLTextAreaElement>(`#item-0-${k}`);
        return t.dataset.hint ?? t.placeholder;
      }, k);
    ok(w + ' words', (await ph(0)).startsWith('Write here') && (await ph(7)) === HINT);
    await p.click(wide ? '#item-2-7' : '#item-0-7');
    await p.waitForTimeout(100);
    if (await p.locator('#item-2-7[data-hint]').count()) {
      ok(
        w + ' note on screen',
        await p.evaluate(() => {
          const r = document.querySelector('.hint').getBoundingClientRect();
          const c = document.querySelector('#item-2-7').getBoundingClientRect();
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            r.top >= c.bottom &&
            r.top < c.bottom + 12 &&
            document.querySelector('.hint').textContent.startsWith('one small')
          );
        }),
      );
    }
    await p.screenshot({ path: `${OUT}hi-${w}.png` });
    if (wide) {
      await p.keyboard.type('x');
      ok(w + ' note goes when writing', (await p.locator('.hint').count()) === 0);
      await p.keyboard.press('Backspace');
      await p.click('#title');
      ok(w + ' and when leaving', (await p.locator('.hint').count()) === 0);
      {
        const r = await p.evaluate(() => {
          const a = [...document.querySelectorAll('.cell.item')];
          return {
            cut: a.filter(c => {
              const h = c.querySelector('.prompt');
              return h.scrollHeight > h.clientHeight + 1;
            }).length,
            fs: Math.min(...a.map(c => parseFloat(getComputedStyle(c.querySelector('.prompt')).fontSize))),
          };
        });
        ok(w + ' prompts whole, smallest ' + r.fs + 'px', !r.cut && r.fs >= 8.4);
      }
      await p.click('#prompt-1-7');
      await p.keyboard.type('s');
      ok(w + ' stops when a prompt is added', (await ph(7)) === 'Write here');
      await p.keyboard.press('Backspace');
      ok(w + ' back again', (await ph(7)) === HINT);
      if (w === 1366) {
        await p.hover('#item-0-7');
        const a = await p.locator('#grip-0-7').boundingBox(),
          z = await p.locator('#item-0-4').boundingBox();
        await p.mouse.move(a.x + 5, a.y + 5);
        await p.mouse.down();
        await p.mouse.move(z.x + 20, z.y + 20, { steps: 8 });
        await p.mouse.up();
        await p.waitForTimeout(500);
        ok('hint moves with its blank prompt', (await p.inputValue('#prompt-0-4')) === '' && (await ph(4)) === HINT);
        for (const t of ['pdf', 'pen', 'svg', 'md']) {
          await p.click('#export');
          const [d] = await Promise.all([p.waitForEvent('download'), p.click('#export-' + t)]);
          const f = OUT + 'hint.' + t;
          await d.saveAs(f);
          const x = /pdf|pen/.test(t) ? execFileSync('pdftotext', [f, '-']).toString() : fs.readFileSync(f, 'utf8');
          ok(t + ' without hints', !/small step|Write here/.test(x));
        }
      }
    } else await p.click('#undo', { force: true }).catch(() => {});
    ok(w + ' no errors ' + errs, !errs.length);
    await p.close();
  }),
);
await finish(b);
