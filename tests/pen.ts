// "Room for your pen": one page, everything typed is there, nothing else is, in every lettering, all vectors.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { BASE, chromium, finish, ok, OUT, SAMPLE } from './setup.ts';

const FULL = SAMPLE;
const run = (c: string, ...a: string[]) => execFileSync(c, a).toString(),
  flat = (t: string) => t.replace(/\s+/g, '');
const FEW = {
  ...FULL,
  title: '',
  centre: 'More time outside',
  prompts: [
    'Take a course or training',
    'Read a book or magazine',
    'Watch a film or series',
    'Listen to a podcast',
    'Connect with someone new',
    'Join a book club or study group with friends',
    'Do something fun and playful',
    '',
  ],
  areas: FULL.areas.map((_, i) => ({
    name: ['Health', 'Friends'][i] ?? '',
    free: false,
    freeText: '',
    items: Array(8)
      .fill('')
      .map((_, k) => (i === 0 && k === 2 ? '🌱' : '')),
  })),
};
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1366, height: 850 } });
const errs: string[] = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto(BASE);
await p.waitForTimeout(300);
const get = async (name: string) => {
  await p.click('#export');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }), p.click('#export-pen')]);
  ok(d.suggestedFilename(), / \d{4}-\d\d-\d\d \d\d\.\d\d with room to write\.pdf$/.test(d.suggestedFilename()));
  const f = `${OUT}pen-${name}.pdf`;
  await d.saveAs(f);
  await p.waitForTimeout(100);
  const i = run('pdfinfo', f);
  ok(`${name} one page`, /Pages:\s+1\n/.test(i) && /1190.55 x 841.89/.test(i));
  console.log('     ', await p.textContent('#toast span'), fs.statSync(f).size);
  return flat(run('pdftotext', '-raw', f, '-')); // raw: guessing at the layout can lose a letter that is in the file
};
const open = async (j: object) => {
  await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(j)) });
  await p.waitForTimeout(200);
  if (await p.isVisible('#ask-yes')) await p.click('#ask-yes');
  await p.waitForTimeout(300);
};
const count = (s: string, x: string) => s.split(x).length - 1;
let t = await get('empty');
ok(
  'empty: small titles only',
  count(t, 'pages') === 8 && t.startsWith('MyMandala') && t.includes('MandalaCompass©2026DorisHuang') && !/heart|Name|Adda|Area/.test(t),
);
await open(FEW);
t = await get('few');
ok('few: all there', count(t, 'Health') === 2 && count(t, 'Friends') === 2 && count(t, 'Moretimeoutside') === 1 && count(t, '🌱') === 1);
ok(
  'few: no pictures',
  run('pdfimages', '-list', OUT + 'pen-few.pdf')
    .trim()
    .split('\n').length === 2,
);
for (const l of ['clean', 'airy', 'storybook', 'elegant', 'journal', 'handwritten']) {
  await open({ ...FULL, title: 'Doors & windows', lettering: l });
  t = await get(l);
  const want = FULL.areas.flatMap(a => (a.free ? [a.name, ...a.freeText.split('\n')] : [a.name, ...a.items])).filter(x => /^[\x20-\x7eÀ-ž一-鿿、。]+$/.test(x));
  const miss = want.filter(x => !t.includes(flat(x)));
  ok(`${l}: ${want.length} texts all there ${miss.slice(0, 2)}`, want.length > 10 && !miss.length && t.includes('Doors&windows'));
}
for (const [w, h] of [
  [360, 740],
  [320, 568],
  [740, 360],
  [768, 1024],
  [1366, 700],
]) {
  await p.setViewportSize({ width: w, height: h });
  await p.waitForTimeout(200);
  await p.click('#export');
  await p.click('#a4');
  const r = await p.evaluate(() => {
    const m = document.querySelector<HTMLElement>('#export-menu'),
      r = m.getBoundingClientRect();
    return [
      !m.hidden && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && m.scrollWidth <= m.clientWidth,
      m.scrollHeight > m.clientHeight,
      document.querySelector('#a4').getAttribute('aria-pressed'),
      document.querySelectorAll('#paper [aria-pressed=true]').length,
    ];
  });
  ok(`menu ${w}x${h} scrolls:${r[1]}`, r[0] && r[2] === 'true' && r[3] === 1);
  await p.screenshot({ path: `${OUT}pm-${w}.png` });
  await p.keyboard.press('Escape');
}
ok('no errors ' + errs, !errs.length);
await finish(b);
