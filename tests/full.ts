import fs from 'node:fs';
import { BASE, chromium, finish, ok, OUT, SAMPLE } from './setup.ts';

const S = JSON.stringify(SAMPLE);
const b = await chromium.launch();
{
  const c = await b.newContext({ viewport: { width: 1366, height: 1700 }, acceptDownloads: true }),
    p = await c.newPage();
  const errs: string[] = [],
    urls: string[] = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('request', r => urls.push(r.url()));
  const dl = async (id: string) => {
    const [d] = (await p.click('#export'), await Promise.all([p.waitForEvent('download'), p.click(id)]));
    return fs.readFileSync(await d.path(), 'utf8');
  };
  const imp = (t: string) => p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(t) });
  await p.goto(BASE);
  ok('centre starts empty', (await p.inputValue('#centre')) === '' && (await p.getAttribute('#centre', 'placeholder')) === 'What’s at the heart of this?');
  for (const w of [1000, 1366]) {
    await p.setViewportSize({ width: w, height: 1700 });
    await p.waitForTimeout(150);
    await p.locator('.chart > .block:nth-child(5)').screenshot({ path: OUT + 'c' + w + '.png' });
  }
  const H0 = await p.evaluate(() =>
    [...document.querySelectorAll('.block:not([data-kind]) .name,.block[data-kind] .name')].map(n => getComputedStyle(n).backgroundColor).join(),
  );
  await p.click('#name-0-twin');
  await p.keyboard.type('Rest');
  ok('name in both', (await p.inputValue('#name-0')) === 'Rest');
  await p.click('#name-0');
  await p.keyboard.press('End');
  await p.keyboard.type(' well');
  ok('name syncs back', (await p.inputValue('#name-0-twin')) === 'Rest well');
  await p.click('#item-0-0');
  await p.keyboard.type('Nap');
  await p.locator('#grip-0-0').hover();
  await p.mouse.down();
  const t = await p.locator('#item-0-5').boundingBox();
  await p.mouse.move(t.x + 20, t.y + 20, { steps: 6 });
  await p.mouse.up();
  ok('drag item', (await p.inputValue('#item-0-5')) === 'Nap' && (await p.inputValue('#item-0-0')) === '');
  await p.click('#undo');
  ok('undo drag', (await p.inputValue('#item-0-0')) === 'Nap');
  await p.keyboard.press('Control+Shift+Z');
  ok('redo drag', (await p.inputValue('#item-0-5')) === 'Nap');
  await p.click('#item-0-5');
  await p.click('#grip-0-5');
  await p.click('#pop--1');
  ok(
    'pop follows and closes',
    (await p.evaluate(() => document.activeElement.id)) === 'pop--1' &&
      (await p.locator('.pop').count()) === 1 &&
      !!(await p.locator('#grip-0-4[aria-expanded=true]').count()),
  );
  await p.keyboard.press('Escape');
  ok('pop closed', (await p.locator('.pop').count()) === 0 && (await p.evaluate(() => document.activeElement.id)) === 'grip-0-4');
  ok('title moved in another area', (await p.inputValue('#prompt-3-4')) === 'Put on my student hat');
  ok('button moves item', (await p.inputValue('#item-0-4')) === 'Nap');
  await p.focus('#grip-0-4');
  await p.keyboard.press('ArrowRight');
  ok('arrow key moves item', (await p.inputValue('#item-0-5')) === 'Nap' && (await p.evaluate(() => document.activeElement.id)) === 'grip-0-5');
  await p.click('#name-0-twin');
  await p.locator('#grip-0-name-twin').hover();
  await p.mouse.down();
  const u = await p.locator('#name-7').boundingBox();
  await p.mouse.move(u.x + 20, u.y + 20, { steps: 6 });
  await p.mouse.up();
  let j = JSON.parse(await dl('#export-json'));
  ok('area drag carries name and item', j.areas[7].name === 'Rest well' && j.areas[7].items[5] === 'Nap' && !('colour' in j.areas[7]));
  const hues = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('.block:not([data-kind]) .name,.block[data-kind] .name')].map(n => getComputedStyle(n).backgroundColor).join(),
    );
  ok('colours stay after drag', (await hues()) === H0);
  await p.click('#name-7');
  await p.click('#grip-7-name');
  ok('says what it trades places with', (await p.textContent('.pop.moving')) === `Trade places with←${(await p.inputValue('#name-6')) || 'Area 7'}`);
  await p.click('#pop--1');
  ok('colours stay after button', (await hues()) === H0);
  await p.click('#undo');
  ok('colours stay after undo', (await hues()) === H0);
  await p.click('#name-7');
  await p.click('#shape-open');
  await p.click('#free-7');
  await p.keyboard.type('open\nair');
  await p.click('#shape-boxes');
  ok('items kept after free', (await p.inputValue('#item-7-5')) === 'Nap');
  await p.click('#shape-open');
  ok('free text kept', (await p.inputValue('#free-7')) === 'open\nair');
  await p.focus('#shape-open');
  await p.keyboard.press('ArrowLeft');
  ok('arrow keys choose the boxes', (await p.evaluate(() => document.activeElement.id)) === 'shape-boxes' && (await p.isVisible('#item-7-5')));
  await p.keyboard.press('ArrowRight');
  ok('and the open box again', (await p.evaluate(() => document.activeElement.id)) === 'shape-open' && (await p.isVisible('#free-7')));
  ok('no old words', !/\b(ex|im)port/i.test(await p.evaluate(() => document.body.innerText)));
  ok(
    'four steps under the heading',
    (await p.locator('#guide li').count()) === 4 &&
      /gone when you close it/.test(await p.textContent('#guide')) &&
      !(await p.textContent('body')).includes('Tap or click'),
  );
  ok('about, not in the sheet', (await p.isVisible('#about')) && /© 2026 Doris Huang\./.test(await p.textContent('#about')));
  ok(
    'sheet holds only the chart',
    (await p.evaluate(() => [...document.querySelector('.sheet').children].map(n => n.className).join())) === 'cell title,chart,credit',
  );
  await p.click('#prompt-1-2');
  ok('shared lit, no note', (await p.locator('.tip').count()) === 0 && (await p.locator('.cell.shared').count()) === 7);
  await p.screenshot({ path: OUT + 's1.png' });
  await p.keyboard.press('Control+End');
  await p.keyboard.type(' slowly');
  ok(
    'title edit shared',
    await p.evaluate(() =>
      [0, 1, 2, 3, 4, 5, 6].every(i => document.querySelector<HTMLTextAreaElement>(`#prompt-${i}-2`).value === 'Popcorn time! slowly'),
    ),
  );
  await imp(S);
  await p.waitForSelector('#ask[open]');
  await p.click('#ask-no');
  ok('import refused keeps page', (await p.inputValue('#name-7')) === 'Rest well');
  await imp(S);
  await p.click('#ask-yes');
  await p.waitForTimeout(200);
  const out = await dl('#export-json');
  ok('JSON round trip exact', JSON.stringify(JSON.parse(out)) === S);
  {
    const v1 = JSON.parse(S);
    v1.version = 1;
    const mix = ['stone', 'wheat', 'clay', 'sea', 'rose', 'sky', 'lilac', 'sage'];
    const old = (x: { areas: object[] }) => {
      x.areas.forEach((a: { colour?: string }, i) => {
        a.colour = mix[i];
      });
      return x;
    };
    old(v1);
    delete v1.prompts;
    delete v1.title;
    await imp(JSON.stringify(v1));
    await p.click('#ask-yes');
    await p.waitForTimeout(200);
    const o = JSON.parse(await dl('#export-json'));
    ok(
      'version 1 file opens',
      JSON.stringify(o.areas) === JSON.stringify(JSON.parse(S).areas) &&
        (await p.evaluate(() => getComputedStyle(document.querySelector('#name-0').parentElement).backgroundColor)) === 'rgb(203, 213, 174)' &&
        o.prompts.every((x: string) => x === ''),
    );
    {
      const v2 = JSON.parse(S);
      v2.version = 2;
      v2.areas.forEach((a: { colour?: string }) => {
        a.colour = 'sky';
      });
      delete v2.title;
      await imp(JSON.stringify(v2));
      await p.click('#ask-yes');
      await p.waitForTimeout(200);
      const o = JSON.parse(await dl('#export-json'));
      ok('version 2 file opens', JSON.stringify(o.prompts) === JSON.stringify(v2.prompts) && o.title === '');
    }
    {
      const v4 = JSON.parse(S);
      v4.version = 4;
      delete v4.theme;
      delete v4.lettering;
      await imp(JSON.stringify(v4));
      await p.click('#ask-yes');
      await p.waitForTimeout(200);
      const o = await dl('#export-json');
      ok('version 4 file opens in Earthy', JSON.stringify(JSON.parse(o)) === S);
    }
    {
      const v5 = JSON.parse(S);
      v5.version = 5;
      delete v5.lettering;
      await imp(JSON.stringify(v5));
      await p.click('#ask-yes');
      await p.waitForTimeout(200);
      ok('version 5 file opens in Clean', JSON.stringify(JSON.parse(await dl('#export-json'))) === S);
    }
    await imp(S);
    await p.click('#ask-yes');
    await p.waitForTimeout(200);
  }
  for (const [n, x] of [
    ['broken', '{oops'],
    ['other app', '{"a":1}'],
    ['newer', S.replace('"version":6', '"version":9')],
    ['damaged', S.replace('"free":true', '"free":"yes"')],
    ['null', 'null'],
  ]) {
    await imp(x);
    await p.waitForTimeout(150);
    const m = await p.textContent('#toast span');
    ok('bad file ' + n + ': ' + m, /just as it was/.test(m) && (await p.inputValue('#centre')) === '2027');
  }
  ok('import text not run as HTML', !(await p.evaluate(() => 'HACK' in window || document.querySelector('main img'))));
  let asked = 0;
  p.on('dialog', d => {
    asked++;
    d.accept();
  });
  await p.reload();
  ok('no warning when exported', asked === 0);
  await p.click('#item-3-3');
  await p.keyboard.type('x');
  await p.reload();
  ok('warning when not exported', asked === 1);
  ok('reload is empty', (await p.inputValue('#item-3-3')) === '');
  ok('nothing stored', (await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)) === 0);
  await p.click('#item-3-3');
  await p.keyboard.type('x');
  await p.click('#clear-open');
  await p.click('#clear-everything');
  ok('start over', (await p.inputValue('#item-3-3')) === '');
  await p.click('#undo');
  ok('undo start over', (await p.inputValue('#item-3-3')) === 'x');
  await p.click('#redo');
  ok('redo button', (await p.inputValue('#item-3-3')) === '' && (await p.isDisabled('#redo')));
  await p.click('#undo');
  ok('undo again', (await p.inputValue('#item-3-3')) === 'x' && (await p.isEnabled('#redo')));
  await p.click('#item-3-4');
  await p.keyboard.type('y');
  ok('new writing clears redo', await p.isDisabled('#redo'));
  await p.click('#undo');
  await p.keyboard.press('Control+z');
  ok('undo typing', (await p.inputValue('#item-3-3')) === '');
  const [d] = await Promise.all([
    p.waitForEvent('download'),
    (async () => {
      await p.click('#export');
      await p.click('#export-pdf');
    })(),
  ]);
  await d.saveAs(OUT + 'blank.pdf');
  ok('name ' + d.suggestedFilename(), /^My Mandala \d{4}-\d\d-\d\d \d\d\.\d\d\.pdf$/.test(d.suggestedFilename()));
  await imp(S);
  await p.waitForTimeout(300);
  await p.click('#title');
  await p.keyboard.type('Doors & <b>windows</b> 門窗');
  for (const t of ['svg', 'png']) {
    await p.click('#export');
    if (t === 'svg') await p.screenshot({ path: OUT + 'm1.png' });
    const [q] = await Promise.all([p.waitForEvent('download'), p.click('#export-' + t)]);
    await q.saveAs(OUT + 'out.' + t);
    ok(
      q.suggestedFilename() + ' ' + (await p.textContent('#toast span')),
      /^Doors & b windows b 門窗 \d{4}-\d\d-\d\d \d\d\.\d\d\.(svg|png)$/.test(q.suggestedFilename()),
    );
  }
  {
    const m = await dl('#export-md');
    fs.writeFileSync(OUT + 'out.md', m);
    ok(
      'markdown',
      m.startsWith('# Doors & \\<b>') &&
        (m.match(/^## Area/gm) || []).length === 8 &&
        m.includes('- **Read a book:** 去台灣環島旅行') &&
        !m.includes('kept item'),
    );
    await p.click('#export');
    await p.screenshot({ path: OUT + 'm1.png' });
    await p.keyboard.press('Escape');
  }
  await p.focus('#export');
  await p.keyboard.press('Enter');
  await p.keyboard.press('ArrowDown');
  ok('menu keys', (await p.evaluate(() => document.activeElement.id)) === 'export-pdf');
  await p.keyboard.press('Escape');
  ok('menu closes', (await p.isHidden('#export-menu')) && (await p.evaluate(() => document.activeElement.id)) === 'export');
  ok(
    'only own files loaded',
    urls.every(x => x.startsWith(BASE) || x.startsWith('blob:')),
  );
  ok('no errors ' + errs, errs.length === 0);
  for (const w of [1000, 1180, 1920]) {
    await p.setViewportSize({ width: w, height: 820 });
    await p.waitForTimeout(100);
    ok('no sideways scroll ' + w, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await p.setViewportSize({ width: 1180, height: 820 });
  await imp(S);
  await p.click('#ask-yes');
  await p.waitForTimeout(300);
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(100);
  await p.screenshot({ path: OUT + 'w1.png' });
  await p.click('#item-6-1');
  await p.emulateMedia({ colorScheme: 'dark' });
  await p.screenshot({ path: OUT + 'dark.png' });
  await p.setViewportSize({ width: 768, height: 1024 });
  await p.waitForTimeout(200);
  await p.emulateMedia({ colorScheme: 'light' });
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: OUT + 'ipad.png', fullPage: true });
  ok('ipad full chart', (await p.locator('.chart .cell').count()) > 60 && (await p.evaluate(() => document.documentElement.scrollWidth)) === 768);
  {
    const Y = () =>
      p.evaluate(() => {
        const r = document.querySelector('.sheet').getBoundingClientRect();
        return Math.round(r.top + scrollY);
      });
    await p.click('#centre');
    const y = await Y();
    await p.click('#item-1-6');
    const y2 = await Y();
    await p.click('#item-6-1');
    ok('chart stays still ' + [y, y2, await Y()], y === y2 && y === (await Y()));
    await p.setViewportSize({ width: 1024, height: 768 });
    await p.waitForTimeout(150);
    await p.click('#centre');
    const z = await Y();
    await p.click('#item-6-1');
    ok('still at 1024 ' + z, z === (await Y()));
    await p.setViewportSize({ width: 768, height: 1024 });
    await p.waitForTimeout(150);
  }
  await p.click('#item-1-0');
  await p.click('#zoom');
  await p.click('#item-1-1');
  await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + 'ipad2.png' });
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + 'big.png' });
  await p.click('#next');
  ok('next area', (await p.inputValue('#name-2')) === 'Emoji 🎉');
  await p.click('#back');
  ok('back to chart', (await p.evaluate(() => document.activeElement.id)) === 'grow-2');
}
{
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }),
    p = await c.newPage();
  await p.goto(BASE);
  ok('phone about', await p.isVisible('#about'));
  ok(
    'phone groups',
    (await p.isVisible('#more')) &&
      (await p.isHidden('#import-json')) &&
      (await p.isHidden('#clear-open')) &&
      (await p.isHidden('#tools')) &&
      (await p.isVisible('#undo')),
  );
  ok('phone width', (await p.evaluate(() => document.documentElement.scrollWidth)) === 360);
  await p.fill('#name-1', 'Play');
  await p.tap('#go-1-name-1');
  ok(
    'phone colour stays',
    (await p.evaluate(() => getComputedStyle(document.querySelector('#name-2').closest('.card')).backgroundColor)) === 'rgb(235, 191, 163)',
  );
  ok('phone area moves', (await p.inputValue('#name-2')) === 'Play');
  await p.tap('#open-2');
  await p.fill('#item-2-0', 'kite');
  ok('no about while writing in an area', await p.isHidden('#about'));
  ok('bar hides while typing', await p.isHidden('#undo'));
  await p.evaluate(() => {
    (document.activeElement as HTMLElement).blur();
    scrollTo(0, 0);
  });
  await p.waitForTimeout(100);
  await p.screenshot({ path: OUT + 'n3.png' });
  await p.tap('#undo');
  ok('phone undo', (await p.inputValue('#item-2-0')) === '');
  await p.tap('#redo');
  ok('phone redo', (await p.inputValue('#item-2-0')) === 'kite');
  await p.tap('#edit-prompts');
  await p.fill('#prompt-null-7', '');
  await p.tap('#tab-areas');
  await p.tap('#open-2');
  await p.tap('#add-7');
  ok('add a title opens it', (await p.evaluate(() => document.activeElement.id)) === 'prompt-null-7');
  await p.evaluate(() => (document.activeElement as HTMLElement).blur());
  await p.tap('#more');
  await p.screenshot({ path: OUT + 'n4.png' });
  {
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.tap('#more-import')]);
    ok('phone import', !!fc);
  }
  await p.tap('#more');
  await p.tap('#more-clear');
  await p.waitForSelector('#clear[open]');
  await p.tap('#clear-stay');
  ok('phone start over asks', true);
  await p.tap('#tab-areas');
  await p.tap('#open-2');
  await p.screenshot({ path: OUT + 'n1.png', fullPage: true });
  await p.tap('#edit-prompts');
  const g = await p.locator('#grip-null-0').boundingBox(),
    h = await p.locator('#prompt-null-2').boundingBox();
  const cdp = await c.newCDPSession(p);
  const T = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await T('touchStart', g.x + 20, g.y + 20);
  for (let i = 1; i <= 6; i++) await T('touchMove', g.x + 20 + i, g.y + 20 + ((h.y + 10 - g.y) * i) / 6);
  await T('touchEnd');
  await p.waitForTimeout(800);
  ok('touch drag', (await p.inputValue('#prompt-null-2')) === 'Put on my student hat');
  await p.screenshot({ path: OUT + 'n0.png', fullPage: true });
  await p.tap('#tab-areas');
  await p.screenshot({ path: OUT + 'n2.png', fullPage: true });
  await p.tap('#open-2');
  ok('action moved with title', (await p.inputValue('#item-2-2')) === 'kite');
  await p.setViewportSize({ width: 800, height: 740 });
  await p.waitForTimeout(200);
  ok('a wider window shows the area and its controls', (await p.isVisible('.panel #shape-boxes')) && (await p.inputValue('#item-2-2')) === 'kite');
  await p.setViewportSize({ width: 360, height: 740 });
  await p.waitForTimeout(200);
  await p.tap('#export');
  await p.screenshot({ path: OUT + 'm2.png' });
  for (const [id, end] of [
    ['pdf', '.pdf'],
    ['json', '.json'],
  ]) {
    if (id === 'json') await p.tap('#export');
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.tap('#export-' + id)]);
    ok('phone download ' + d.suggestedFilename(), d.suggestedFilename().endsWith(end));
  }
}
await finish(b);
