// "See an example": opens on an untouched page, asks before replacing words, and there is always a way back.
import fs from 'node:fs';
import { BASE, chromium, finish, ok, OUT, SITE } from './setup.ts';

const EX = JSON.stringify(JSON.parse(fs.readFileSync(SITE + 'example.json', 'utf8')));
const b = await chromium.launch();
await Promise.all(
  [
    [1366, 900],
    [768, 1024],
    [360, 740],
    [320, 568],
  ].map(async ([w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700 }),
      p = await c.newPage();
    p.setDefaultTimeout(8000);
    const errs: string[] = [],
      got: string[] = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('request', r => got.push(r.url()));
    await p.goto(BASE);
    await p.waitForTimeout(400);
    const phone = w < 700,
      over = async () => {
        if (phone) {
          await p.click('#more');
          await p.click('#more-clear');
        } else await p.click('#clear-open');
      },
      see = () => (phone ? p.tap('#example') : p.click('#example'));
    const save = async () => {
      await p.click('#export');
      const [d] = await Promise.all([p.waitForEvent('download'), p.click('#export-json')]);
      return JSON.stringify(JSON.parse(fs.readFileSync(await d.path(), 'utf8')));
    };
    const blank = await save();
    ok(w + ' not loaded before', !got.some(u => u.endsWith('example.json')));
    await p.screenshot({ path: `${OUT}ex-${w}-0.png` });
    await see();
    await p.waitForTimeout(400);
    ok(w + ' opens without asking', !(await p.isVisible('#ask')) && (await save()) === EX);
    await p.click('#toast button');
    await see();
    await p.waitForTimeout(300);
    ok(w + ' again, no question', !(await p.isVisible('#ask')));
    console.log('     ', await p.textContent('#toast span'));
    await p.screenshot({ path: `${OUT}ex-${w}-1.png` });
    if (!phone) {
      const [name, action, prompt] = await p.evaluate(() => {
        const sizes = (q: string) =>
          [...document.querySelectorAll<HTMLTextAreaElement>('.wide ' + q)].filter(e => e.value).map(e => parseFloat(getComputedStyle(e).fontSize));
        const actions = [...sizes('.cell.item textarea:not(.prompt)'), ...sizes('.free .cell:not(.name) textarea')];
        return [Math.min(...sizes('.cell.name textarea')), Math.max(...actions), Math.max(...sizes('.prompt'))];
      });
      ok(`${w} area names ${name}, then actions ${action}, then prompts ${prompt}`, name > action && action > prompt);
    }
    await over();
    await p.waitForTimeout(200);
    ok(w + ' start over, no question', !(await p.isVisible('#clear')) && (await save()) === blank);
    await see();
    await p.waitForTimeout(300);
    await p.click('#undo');
    await p.waitForTimeout(100);
    ok(w + ' undo to blank', (await save()) === blank);
    await p.fill(phone ? '#centre' : '#centre', 'My own words');
    await p.waitForTimeout(1200);
    await see();
    await p.waitForTimeout(300);
    ok(w + ' asks', await p.isVisible('#ask'));
    await p.screenshot({ path: `${OUT}ex-${w}-2.png` });
    await p.click('#ask-no');
    const mine = await save();
    ok(w + ' kept', mine.includes('My own words'));
    await see();
    await p.waitForTimeout(200);
    await p.click('#ask-yes');
    await p.waitForTimeout(300);
    ok(w + ' replaced', (await save()) === EX);
    await p.click('#undo');
    await p.waitForTimeout(100);
    ok(w + ' undo brings words back', (await save()) === mine);
    await see();
    await p.click('#ask-yes');
    await p.waitForTimeout(300);
    await p.fill('#centre', 'changed');
    await over();
    await p.waitForTimeout(200);
    ok(w + ' start over asks once the example is changed', await p.isVisible('#clear'));
    await p.click('#clear-stay');
    await p.route('**/example.json', r => r.abort());
    await see();
    await p.waitForTimeout(300);
    ok(w + ' offline ' + (await p.textContent('#toast span')), (await save()).includes('changed'));
    ok(w + ' no errors ' + errs, !errs.length);
    await c.close();
  }),
);
await finish(b);
