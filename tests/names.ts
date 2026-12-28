// Names of downloaded files: title, local date and time, valid on every computer whatever the title is.
import fs from 'node:fs';
import { BASE, chromium, finish, ok, OUT } from './setup.ts';

const b = await chromium.launch();
for (const [zone, when] of [
  ['America/Toronto', '2026-12-28 17.49'],
  ['Asia/Taipei', '2026-12-29 06.49'],
]) {
  const c = await b.newContext({ viewport: { width: 1366, height: 900 }, timezoneId: zone }),
    p = await c.newPage();
  await p.clock.setFixedTime(new Date('2026-12-28T22:49:29Z'));
  await p.goto(BASE);
  await p.waitForTimeout(400);
  const get = async (id: string) => {
    await p.click('#export');
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }), p.click('#export-' + id)]);
    const f = `${OUT}names-${id}`;
    await d.saveAs(f);
    return [d.suggestedFilename(), f];
  };
  for (const [id, end] of [
    ['pdf', '.pdf'],
    ['pen', ' with room to write.pdf'],
    ['png', '.png'],
    ['svg', '.svg'],
    ['md', '.md'],
    ['json', '.json'],
  ]) {
    const [n] = await get(id);
    ok(`${zone} ${n}`, n === `My Mandala ${when}${end}`);
  }
  await p.fill('#title', '慢慢來 🌱 my year');
  await p.waitForTimeout(100);
  const [n, f] = await get('json');
  ok(n, n === `慢慢來 🌱 my year ${when}.json`);
  await p.reload();
  await p.setInputFiles('#file', { name: n, mimeType: 'application/json', buffer: fs.readFileSync(f) });
  await p.waitForTimeout(400);
  ok('opens again', (await p.inputValue('#title')) === '慢慢來 🌱 my year');
  if (zone === 'America/Toronto') {
    const T = {
      '': 'My Mandala',
      '   ': 'My Mandala',
      '///': 'My Mandala',
      '...': 'My Mandala',
      'Work/life: 50\\50?': 'Work life 50 50',
      'a\nb\tc': 'a b c',
      '.hidden': 'hidden',
      CON: 'CON',
      '\u202Egnp.exe': 'gnp.exe',
      '👨‍👩‍👧 home': '👨‍👩‍👧 home',
      '\ud800x': 'x',
      नमस्ते: 'नमस्ते',
      Été: 'Été',
    };
    const names = await p.evaluate(
      async ({ ts, at }) => {
        const { fileName } = (await import(new URL('file.js', document.baseURI).href)) as typeof import('../src/file.ts');
        return ts.map(t => fileName(t, 'pdf', '', new Date(at)));
      },
      { ts: Object.keys(T), at: '2026-12-28T22:49:29Z' },
    );
    Object.values(T).forEach((w, i) => ok('title ' + JSON.stringify(Object.keys(T)[i]) + ' -> ' + names[i], names[i] === `${w} ${when}.pdf`));
    const long = await p.evaluate(async () => {
      const { fileName } = (await import(new URL('file.js', document.baseURI).href)) as typeof import('../src/file.ts');
      return ['a'.repeat(20000), '門'.repeat(500), '👨‍👩‍👧'.repeat(300), 'word '.repeat(99)].map(t =>
        fileName(t, 'pdf', ' with room to write', new Date(2026, 0, 2, 3, 4)),
      );
    });
    for (const n of long) {
      fs.writeFileSync(OUT + '' + n, 'x');
      fs.unlinkSync(OUT + '' + n);
      ok(
        `long ${Buffer.byteLength(n)} bytes ${n.slice(-48)}`,
        Buffer.byteLength(n) <= 240 && /\S 2026-01-02 03\.04 with room to write\.pdf$/.test(n) && !n.includes('\ufffd') && !/\u200d /.test(n),
      );
    }
  }
  await c.close();
}
await finish(b);
