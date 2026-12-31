// An untouched page downloads as a clean empty sheet: titles only, no placeholders.
import { execFileSync } from 'node:child_process';
import { BASE, chromium, finish, ok, OUT } from './setup.ts';

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1366, height: 850 } });
await p.goto(BASE);
await p.waitForTimeout(300);
for (const t of ['pdf-letter', 'pdf-a4', 'svg', 'png']) {
  await p.click('#export');
  if (t.includes('-')) await p.click('#' + t.slice(4));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#export-' + t.split('-')[0])]);
  const f = OUT + 'empty-' + t + '.' + t.split('-')[0];
  await d.saveAs(f);
  if (t.startsWith('pdf')) {
    const x = execFileSync('pdftotext', [f, '-']).toString().replace(/\s+/g, ' ');
    const n = (x.match(/\bpages\b/g) || []).length;
    const clean = x.includes('Mandala Compass © 2026 Doris Huang') && x.startsWith('My Mandala') && n === 8 && !/heart of|Name this|Add a|Write|Area/.test(x);
    ok(`${t} ${n}`, clean);
  }
}
await p.screenshot({ path: OUT + 'ab1.png', fullPage: true });
await p.setViewportSize({ width: 360, height: 740 });
await p.waitForTimeout(200);
await p.evaluate(() => scrollTo(0, 1e6));
await p.waitForTimeout(100);
await p.screenshot({ path: OUT + 'ab2.png' });
await finish(b);
