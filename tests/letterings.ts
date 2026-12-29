// Every lettering: loads only when wanted, nothing cut in the cells, undo, and the same letters in the PDF, SVG, PNG and JSON.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { BASE, chromium, finish, ok, OUT, SAMPLE } from './setup.ts';

const S = JSON.stringify(SAMPLE);
const F = {
  clean: /DMSans/,
  soft: /Nunito/,
  bookish: /MandalaSerif/,
  handwritten: /Kalam/,
  airy: /MandalaRound/,
  storybook: /Fraunces/,
  elegant: /CormorantGaramond/,
  journal: /Caveat/,
};
const b = await chromium.launch();
await Promise.all(
  [
    [1366, 900],
    [768, 1024],
    [360, 740],
  ].map(async ([w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.setDefaultTimeout(9000);
    const errs: string[] = [],
      got = new Set<string>();
    p.on('pageerror', e => errs.push(e.message));
    p.on('request', r => got.add(r.url().split('/').pop()));
    await p.goto(BASE);
    await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(S) });
    await p.waitForTimeout(400);
    await p.click('#toast button');
    ok(w + ' other fonts not loaded at first', ![...got].some(x => /Nunito|Mandala|Kalam|Fraunces|Cormorant|Caveat/.test(x)));
    const dl = async (id: string) => {
      await p.click('#export');
      const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click(id)]);
      return d.path();
    };
    for (const id of Object.keys(F)) {
      await p.click('#style');
      await p.click('#lettering-' + id);
      await p.waitForTimeout(500);
      ok(
        w + ' ' + id + ' menu',
        await p.evaluate(i => {
          const m = document.querySelector('.styles'),
            r = m.getBoundingClientRect(),
            on = [...m.querySelectorAll('[aria-pressed=true]')].map(b => b.id).join();
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            m.scrollWidth <= m.clientWidth &&
            on === 'theme-earthy,lettering-' + i + ',words-regular' &&
            [...m.querySelectorAll('button')].every(b => b.scrollWidth <= b.clientWidth)
          );
        }, id),
      );
      if (id === 'bookish') await p.screenshot({ path: `${OUT}le-${w}-menu.png` });
      await p.keyboard.press('Escape');
      const r = await p.evaluate(() => {
        const o = [];
        for (const t of document.querySelectorAll<HTMLTextAreaElement>('.wide .cell textarea')) {
          if (!t.value) continue;
          const mid = t.closest('.name,.centre,.title');
          if (!t.matches('[id^=item-6],[id^=free]') && t.scrollHeight > t.clientHeight + (mid ? 6 : 1))
            o.push(t.id + ' ' + t.scrollHeight + '>' + t.clientHeight);
        }
        return {
          o,
          font: getComputedStyle(document.querySelector('.sheet')).fontFamily,
          ui: getComputedStyle(document.querySelector('h1')).fontFamily,
          side: document.documentElement.scrollWidth > innerWidth,
        };
      });
      ok(`${w} ${id} fits ${r.o.slice(0, 4)}`, !r.o.length && !r.side && r.font.includes(id) && !r.ui.includes('Sheet'));
      await p.screenshot({ path: `${OUT}le-${w}-${id}.png` });
      if (w === 1366) {
        const j = JSON.parse(fs.readFileSync(await dl('#export-json'), 'utf8'));
        ok(id + ' json', j.lettering === id && JSON.stringify({ ...j, lettering: 'clean' }) === S);
        const f = `${OUT}le-${id}.pdf`;
        fs.copyFileSync(await dl('#export-pdf'), f);
        console.log('     ', await p.textContent('#toast span'));
        const pf = execFileSync('pdffonts', [f]).toString(),
          tx = execFileSync('pdftotext', [f, '-']).toString();
        ok(
          id + ' pdf',
          (pf.match(F[id as keyof typeof F]) || []).length &&
            (id === 'clean' || !/DMSans-SemiBold/.test(pf)) &&
            /Office hours: affinity AVAWAY/.test(tx.replace(/\s+/g, ' ')) &&
            tx.includes('去台灣環島旅行') &&
            tx.includes('Donaudampf'),
        );
        for (const t of ['svg', 'png']) fs.copyFileSync(await dl('#export-' + t), `${OUT}le-${id}.${t}`);
      }
    }
    if (w >= 700) {
      await p.click('#name-1');
      await p.click('#zoom');
      await p.click('#prompt-1-2');
      ok(w + ' note keeps the page font', await p.evaluate(() => !getComputedStyle(document.querySelector('.tip')).fontFamily.includes('Sheet')));
      await p.click('#back');
    }
    const c = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--lettering'));
    await p.waitForTimeout(1300);
    await p.click('#style');
    await p.click('#lettering-soft');
    await p.keyboard.press('Escape');
    await p.click('#undo');
    ok(w + ' undo', (await c()).includes('journal'));
    await p.click('#redo');
    ok(w + ' redo', (await c()).includes('soft'));
    await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(S.replace('"clean"', '"gone"')) });
    await p.click('#ask-yes');
    await p.waitForTimeout(200);
    ok(w + ' unknown opens in Clean', (await c()).includes('clean'));
    ok(w + ' no errors ' + errs, !errs.length);
    await p.close();
  }),
);
await finish(b);
