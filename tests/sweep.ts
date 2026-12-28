// Every width from small phone to desktop: nothing in the header or controls may overlap, spill or stick out.
import { BASE, chromium, finish, ok, OUT } from './setup.ts';

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
await p.goto(BASE);
await p.setInputFiles('#file', OUT + 'sample.json');
await p.waitForTimeout(300);
const check = () =>
  p.evaluate(() => {
    const out: string[] = [];
    const R = (n: Element) => {
      const g = document.createRange();
      g.selectNodeContents(n);
      const a = n.getBoundingClientRect(),
        t = g.getBoundingClientRect();
      return { l: Math.min(a.left, t.left || a.left), r: Math.max(a.right, t.right), t: a.top, b: a.bottom };
    };
    const test = (name: string, sel: string) => {
      const ns = [...document.querySelectorAll<HTMLElement>(sel)].filter(n => n.offsetWidth && getComputedStyle(n).visibility !== 'hidden');
      const rs = ns.map(R);
      rs.forEach((a, i) => {
        if (a.r > innerWidth + 1 || a.l < -1) out.push(name + ' sticks out: ' + ns[i].textContent.slice(0, 30));
        for (let j = i + 1; j < rs.length; j++) {
          const c = rs[j];
          if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1)
            out.push(name + ': ' + ns[i].textContent.slice(0, 22) + ' × ' + ns[j].textContent.slice(0, 26));
        }
      });
    };
    test('header', 'h1,#tagline,.actions>button,#more,#export,#guide p,#guide li');
    test('bar', '.mine button,.panel b,.panel button,.panel label,.bar #style');
    const br = document.querySelector<HTMLElement>('.bar').getBoundingClientRect();
    if (br.height > (innerWidth >= 700 ? 67 : 62) && br.height) out.push('bar not one line ' + br.height);
    const h = document.querySelector<HTMLElement>('h1');
    if (h.scrollWidth > h.clientWidth || h.offsetHeight > 44) out.push('name cut');
    const nb = document.querySelector<HTMLElement>('.panel b');
    if (nb && innerWidth >= 700 && nb.clientWidth < 40) out.push('area name too short ' + nb.clientWidth);
    for (const x of document.querySelectorAll<HTMLElement>('header button,.bar button,#style')) {
      const t = x.matches('.link') ? parseFloat(getComputedStyle(x, '::after').height) : x.offsetHeight;
      /* a text link's tap area is larger than its words */ if (x.offsetWidth && (x.offsetWidth < 44 || t < 44)) out.push('small target ' + x.id);
    }
    {
      const c = document.getElementById('style').getBoundingClientRect(),
        f = document.querySelector<HTMLElement>('.sheet').getBoundingClientRect(),
        g = document.getElementById('guide').getBoundingClientRect();
      if (c.bottom > f.top + 1 && c.top < f.bottom && scrollY === 0) out.push('Colours over the sheet');
      if (g.bottom > c.top + 7 && scrollY === 0) out.push('Colours over the lines ' + (g.bottom - c.top));
    }
    test('steps', '.steps button,.steps h2');
    test('tabs', '.tabs button');
    const m = document.getElementById('export-menu');
    m.hidden = false;
    const q = m.getBoundingClientRect();
    if (q.left < 0 || q.right > innerWidth) out.push('export menu sticks out');
    const e = document.getElementById('export').getBoundingClientRect(),
      i = document.querySelector<HTMLElement>('h1').getBoundingClientRect();
    if (e.top > i.bottom) out.push('Export wraps');
    m.hidden = true;
    if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll');
    return out;
  });
const bad: Record<string, number[]> = {};
let n = 0;
for (const mode of ['chart', 'larger']) {
  for (let w = 1500; w >= 320; w -= 10) {
    await p.setViewportSize({ width: w, height: 900 });
    await p.waitForTimeout(25);
    if (w === 1500) {
      if (mode === 'larger') await p.click('#larger');
    }
    if (w === 1500 || w === 690) {
      const s = w >= 700 ? '#item-6-1' : mode === 'larger' ? '#item-6-1' : '#name-6';
      await p.click(s);
      await p.keyboard.type('!');
    }
    for (const m of await check()) {
      (bad[mode + ' ' + m] ??= []).push(w);
    }
    n++;
  }
  await p.setViewportSize({ width: 1500, height: 900 });
  await p.waitForTimeout(100);
}
console.log(n, 'checks');
for (const k in bad) ok(`${k} ${Math.min(...bad[k])}-${Math.max(...bad[k])}`, false);
for (const w of [360, 500, 850, 1000]) {
  await p.setViewportSize({ width: w, height: 420 });
  await p.waitForTimeout(100);
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: `${OUT}h${w}.png` });
}
await finish(b);
