// Start over: each choice clears only what it says, is one Undo step, and keeps the style.
import fs from 'node:fs';
import { BASE, chromium, finish, ok, OUT, SAMPLE } from './setup.ts';

const FULL = { ...structuredClone(SAMPLE), title: 'Mine', theme: 'sea', lettering: 'soft' },
  J = JSON.stringify,
  B = () => Array(8).fill('');
const want = {
  actions: { ...FULL, areas: FULL.areas.map(a => ({ ...a, freeText: '', items: B() })) },
  prompts: { ...FULL, prompts: B() },
  everything: { ...FULL, title: '', centre: '', prompts: B(), areas: FULL.areas.map(() => ({ name: '', free: false, freeText: '', items: B() })) },
};
const b = await chromium.launch();
await Promise.all(
  [
    [1366, 900],
    [768, 1024],
    [360, 740],
    [320, 568],
    [740, 360],
  ].map(async ([w, h]) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    p.setDefaultTimeout(8000);
    const errs: string[] = [];
    p.on('pageerror', e => errs.push(e.message));
    let leave = 0;
    p.on('dialog', d => {
      leave++;
      d.accept();
    });
    await p.goto(BASE);
    await p.waitForTimeout(300);
    const over = async () => {
      if (await p.isVisible('#more')) {
        await p.click('#more');
        await p.click('#more-clear');
      } else await p.click('#clear-open');
    };
    const save = async () => {
      await p.click('#export');
      const [d] = await Promise.all([p.waitForEvent('download'), p.click('#export-json')]);
      return J(JSON.parse(fs.readFileSync(await d.path(), 'utf8')));
    };
    const first = await save();
    await over();
    await p.click('#clear-actions');
    ok(w + ' nothing to clear: ' + (await p.textContent('#toast span')), (await save()) === first && (await p.isDisabled('#undo')));
    await over();
    await p.click('#clear-prompts');
    const open = JSON.parse(await save());
    ok(
      w + ' prompts off an untouched page',
      open.prompts.every((t: string) => !t),
    );
    await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(J(FULL)) });
    await p.waitForTimeout(300);
    ok(w + ' an open sheet is replaced without asking', !(await p.isVisible('#ask')) && (await save()) === J(FULL));
    for (const k of ['actions', 'prompts', 'everything']) {
      await over();
      await p.waitForTimeout(100);
      if (k === 'actions') {
        await p.screenshot({ path: `${OUT}cl-${w}.png` });
        ok(
          w + ' dialog fits',
          await p.evaluate(() => {
            const d = document.querySelector('#clear'),
              r = d.getBoundingClientRect();
            return (
              r.left >= 0 &&
              r.right <= innerWidth &&
              r.top >= 0 &&
              r.bottom <= innerHeight &&
              [...d.querySelectorAll('button')].every(b => b.offsetHeight >= 44)
            );
          }),
        );
        ok(w + ' starts on Stay here', (await p.evaluate(() => document.activeElement.id)) === 'clear-stay');
        await p.keyboard.press('Escape');
        ok(w + ' Escape keeps it', (await save()) === J(FULL));
        await over();
        await p.click('#clear-stay');
        ok(w + ' stay keeps it', (await save()) === J(FULL));
        await over();
      }
      await p.click('#clear-' + k);
      await p.waitForTimeout(150);
      ok(`${w} ${k}`, (await save()) === J(want[k as keyof typeof want]));
      await p.click('#undo');
      await p.waitForTimeout(100);
      ok(`${w} ${k} one undo`, (await save()) === J(FULL));
      await p.click('#redo');
      await p.waitForTimeout(100);
      ok(`${w} ${k} redo`, (await save()) === J(want[k as keyof typeof want]));
      await p.click('#undo');
    }
    await over();
    await p.click('#clear-everything');
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${OUT}cl-${w}-open.png` });
    await p.reload();
    ok(w + ' open sheet leaves quietly', leave === 0);
    ok(w + ' no errors ' + errs, !errs.length);
  }),
);
await finish(b);
