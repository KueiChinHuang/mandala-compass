// Titles and writing: even space, nothing moves on focus, and the "every area" note shows only with one area open, and stays in its cell clear of the text.
import { BASE, chromium, finish, ok, OUT } from './setup.ts';

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
p.setDefaultTimeout(4000);
const errs: string[] = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto(BASE);
const bad: unknown[][] = [];
const st: Record<string, string> = {};
for (const data of ['sample', 'blank']) {
  if (data === 'sample') {
    await p.setInputFiles('#file', OUT + 'sample.json');
    await p.waitForTimeout(300);
  } else {
    await p.reload();
    await p.waitForTimeout(200);
  }
  for (const w of [1500, 1300, 1050, 850, 768, 700])
    for (const mode of ['chart', 'larger']) {
      await p.setViewportSize({ width: w, height: 900 });
      await p.waitForTimeout(60);
      await p.click('#name-1');
      if (mode === 'larger') await p.click('#larger');
      await p.waitForTimeout(60);
      const geo = () =>
        p.evaluate(() =>
          [...document.querySelectorAll('.cell textarea')]
            .map(t => {
              const r = t.getBoundingClientRect(),
                c = getComputedStyle(t);
              return [t.id, r.top + scrollY, r.height, c.paddingTop, c.paddingBottom, c.fontSize].join();
            })
            .join('|'),
        );
      let shown = 0;
      for (let k = 0; k < 8; k++) {
        const g0 = await geo();
        await p.focus(`#prompt-1-${k}`);
        if ((await geo()) !== g0) bad.push([data, w, mode, k, 'moved on focus']);
        const r = await p.evaluate(
          ([k, m]) => {
            const t = document.querySelector('.tip'),
              h = document.getElementById('prompt-1-' + k),
              c = h.parentElement;
            const cs = getComputedStyle(h),
              o = [];
            if (Math.abs(parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) > 0.1 || parseFloat(cs.paddingTop) < 3)
              o.push('padding ' + cs.paddingTop + '/' + cs.paddingBottom);
            if (h.scrollHeight > h.clientHeight + 1) o.push('title cut');
            const vis = !!t && getComputedStyle(t).visibility === 'visible';
            if (!!t !== (m === 'larger')) o.push('note where it should not be, or missing');
            if (vis) {
              const T = t.getBoundingClientRect(),
                C = c.getBoundingClientRect();
              if (T.left < C.left || T.right > C.right || T.top < C.top || T.bottom > C.bottom) o.push('note outside cell');
            }
            return { o, vis };
          },
          [k, mode],
        );
        shown += Number(r.vis);
        r.o.forEach(m => bad.push([data, w, mode, k, m]));
        await p.focus(`#item-1-${k}`);
      }
      st[`${data} ${w} ${mode}`] = shown + '/8';
      await p.focus('#prompt-1-2');
      await p.screenshot({ path: `${OUT}tip-${data}-${w}-${mode}.png` });
      if (mode === 'larger') await p.click('#back').catch(() => {});
      await p.waitForTimeout(40);
    }
}
console.log(JSON.stringify(st));
for (const x of bad) ok(x.join(' '), false);
ok(`no errors ${errs}`, !errs.length);
await finish(b);
