// Files and words that try to misbehave: none of them may run, load anything from another site, or spoil a download.
import fs from 'node:fs';
import { BASE, chromium, finish, ok, SAMPLE, SITE } from './setup.ts';
import type { Page } from 'playwright';
import type { Area } from '../src/file.ts';

// A page that notes what goes wrong: errors, and requests to other sites
type Watched = Page & { away: string[]; errs: string[] };

const S = SAMPLE;
const everywhere = (t: string) => {
  const d = JSON.parse(JSON.stringify(S));
  d.title = d.centre = t;
  d.prompts = d.prompts.map(() => t);
  d.areas.forEach((a: Area, i: number) => {
    a.name = a.freeText = t;
    a.free = i === 7;
    a.items = a.items.map(() => t);
  });
  return JSON.stringify(d);
};
const HTML = '<img src=x onerror="window.HACK=1"><script>window.HACK=1</script>"\'><svg onload=window.HACK=1>';
const hidden = [...'obey'].map(c => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join(''),
  wales = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}';
const b = await chromium.launch();
const fresh = async () => {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 }, acceptDownloads: true }),
    p: Watched = Object.assign(await c.newPage(), { away: [], errs: [] });
  p.on('request', r => {
    if (!r.url().startsWith(BASE) && !/^(blob|data):/.test(r.url())) p.away.push(r.url());
  });
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => {
    if (m.type() === 'error') p.errs.push(m.text());
  });
  await p.goto(BASE);
  return p;
};
const open = async (p: Watched, t: string) => {
  await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(t) });
  await p.waitForSelector('#toast:not([hidden])');
  return p.textContent('#toast span');
};
const get = async (p: Watched, id: string) => {
  await p.click('#export');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#export-' + id)]);
  return fs.readFileSync(await d.path());
};
// Read in an empty tab, because the page itself never turns text into elements
const reader = await b.newPage();
const xml = (t: string | Buffer) =>
  reader.evaluate((t: string) => {
    const d = new DOMParser().parseFromString(t, 'image/svg+xml');
    return (
      !d.querySelector('parsererror') &&
      !d.querySelector('script,foreignObject,a') &&
      [...d.querySelectorAll('*')].every(n =>
        [...n.attributes].every(a => !/^on/i.test(a.name) && (!/href/.test(a.name) || a.value.startsWith('data:image/png'))),
      )
    );
  }, String(t));
await Promise.all([
  (async () => {
    const p = await fresh();
    ok('opens a file full of HTML', /^Welcome back/.test(await open(p, everywhere(HTML))));
    ok('SVG holds only shapes', await xml(await get(p, 'svg')));
    for (const id of ['pdf', 'pen']) {
      const f = (await get(p, id)).toString('latin1');
      ok(id + ' has no actions', f.startsWith('%PDF') && !/\/(JS|JavaScript|OpenAction|URI|Launch|AA)\b/.test(f));
    }
    ok('PNG made', (await get(p, 'png')).length > 1000);
    await p.setViewportSize({ width: 390, height: 800 });
    await p.waitForTimeout(300);
    ok('nothing ran', await p.evaluate(() => !('HACK' in window) && !document.querySelector('main img,main script,main iframe')));
    ok('no errors, nothing from elsewhere ' + p.errs + p.away, !p.errs.length && !p.away.length);
  })(),
  (async () => {
    const p = await fresh();
    await open(p, everywhere(`![pic](https://example.com/a.png) [bank](https://example.com) go${hidden} ${wales}`));
    const m = String(await get(p, 'md'));
    ok('Markdown: links and pictures stay words', !/(^|[^\\])\[/.test(m) && m.includes('!\\[pic\\](https://example.com/a.png)'));
    ok('Markdown: no hidden letters, flags stay', !m.includes(hidden) && m.includes(wales));
  })(),
  (async () => {
    const p = await fresh();
    await open(p, everywhere('a\u0000b\u0008c\uFFFEd\uFFFFe\uD800f\u202Eg'));
    ok('SVG opens after odd characters', await xml(await get(p, 'svg')));
  })(),
  (async () => {
    const p = await fresh();
    await open(p, '{"__proto__":{"polluted":1},' + JSON.stringify(S).slice(1));
    ok('a file changes nothing outside the sheet', await p.evaluate(() => !('polluted' in {})));
    ok(
      'too big a file is refused',
      /too big/.test(
        await (async () => {
          await p.click('#toast button');
          return open(p, ' '.repeat(5000001));
        })(),
      ),
    );
  })(),
  (async () => {
    const p = await fresh();
    await p.click('#item-0-0');
    await p.evaluate(() => document.execCommand('insertText', false, 'x'.repeat(20500)));
    ok('a full space says so', /full/.test(await p.textContent('#toast span')));
    const f = await get(p, 'json');
    await p.reload();
    ok('the longest text opens again', /^Welcome back/.test(await open(p, String(f))) && (await p.inputValue('#item-0-0')).length === 20000);
  })(),
  (async () => {
    const p = await fresh();
    const r = await p.evaluate(async () => {
      const refused = (run: () => void) => {
        try {
          run();
          return false;
        } catch {
          return true;
        }
      };
      const text = refused(() => {
        document.createElement('div').innerHTML = '<b>words</b>';
      });
      const s = document.createElement('script');
      const code = refused(() => {
        s.textContent = 'window.HACK=1';
      });
      s.append('window.HACK=1');
      document.body.append(s);
      let sent = true;
      try {
        await fetch('https://example.com/', { mode: 'no-cors' });
      } catch {
        sent = false;
      }
      return ['HACK' in window, sent, text, code];
    });
    ok('the browser never reads text as elements or code', r[2] && r[3]);
    ok('the browser blocks added scripts and other sites', !r[0] && !r[1] && p.errs.some(e => /Content Security Policy/.test(e)));
  })(),
]);

// The page as it is published keeps its promises in its own code too. lib/ is left out: those files are exact copies of the libraries.
const scripts = fs.readdirSync(SITE, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.js') && !f.startsWith('lib'));
const risky =
  /\b(innerHTML|outerHTML|insertAdjacentHTML|setHTMLUnsafe|parseFromString|createContextualFragment|document\.write|eval|Function\(|localStorage|sessionStorage|indexedDB|document\.cookie|sendBeacon|WebSocket|XMLHttpRequest)\b/;
const found = scripts.filter(f => risky.test(fs.readFileSync(SITE + f, 'utf8')));
ok(`${scripts.length} scripts read no text as HTML, run no text and store nothing ${found}`, scripts.length > 10 && !found.length);
const html = fs.readFileSync(SITE + 'index.html', 'utf8');
ok(
  'the rules for the browser are the strict ones',
  html.includes(
    `content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types 'none'"`,
  ),
);
// Every script the page starts with is named in index.html, and none that waits until it is needed
const start = await b.newPage(),
  started: string[] = [];
start.on('request', r => {
  if (r.url().endsWith('.js')) started.push(r.url().slice(BASE.length).replace(/^\//, ''));
});
await start.goto(BASE);
await start.waitForSelector('.chart');
const named = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]);
ok(`${named.length} scripts load together`, named.length > 10 && [...new Set(started)].sort().join() === ['app.js', ...named].sort().join());
ok('no script or style inside the page itself', !/<script(?![^>]*\bsrc=)|<style[ >]|\son\w+=|\sstyle=/i.test(html));
await finish(b);
