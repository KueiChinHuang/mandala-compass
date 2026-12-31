// The two languages: every word is there, the page opens in the right one, and a switch keeps what people wrote.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import type { Page } from 'playwright';
import { page as chinese, words as zh } from '../src/words/zh-Hant.ts';
import { en } from '../src/words/en.ts';
import { BASE, chromium, finish, ok, OUT, SITE } from './setup.ts';

// ---------- The lists of words ----------
const html = fs.readFileSync(`${SITE}index.html`, 'utf8');
const used = new Set([...html.matchAll(/data-(?:words|label|tip)="(\w+)"/g)].map(m => m[1]));
ok(`every word of the page is in Chinese ${[...used].filter(k => !chinese[k])}`, [...used].every(k => chinese[k]));
ok(`none is left over ${Object.keys(chinese).filter(k => !used.has(k))}`, Object.keys(chinese).every(k => used.has(k)));
ok('8 starting prompts in both, in the same order', en.startPrompts.length === 8 && zh.startPrompts.length === 8 && en.startPrompts.every((t, i) => !t === !zh.startPrompts[i]));
// Characters that only Simplified Chinese has, and 您
const SIMPLIFIED = [...'们这个为说时会来对没还过样让从开关门问间闲闻请谁谢词语读书写长东车马鸟鱼习学觉见观现视频听声买卖钱银错键锁阳阴队难电脑网络档标选择项颜单双变爱发头实点动导储张圆图盘罗领试话记访评论认识调误课谈谊议讯设计画给红绿组织终结约线练经统续维编缩贝负责贵费资质赞进远运连达迟适邻乐节药蓝规则刚创剧办务劳势历压县卫厅号员启园围坚场块坏处备复够夹奖妈孙宁宝审宽寻将尔尝层属岁师带帮库废异弹归当忆怀态总战户执扩扫报护担拥换据捞损摆携'];
const example = fs.readFileSync(`${SITE}example.zh-Hant.json`, 'utf8');
const written = fs.readFileSync(new URL('../src/words/zh-Hant.ts', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '') + example + fs.readFileSync(new URL('../src/themes.ts', import.meta.url), 'utf8');
ok(`no Simplified Chinese ${SIMPLIFIED.filter(c => written.includes(c))}`, !SIMPLIFIED.some(c => written.includes(c)) && !written.includes('您'));
ok('the words chosen for a prompt and for the sheet are used everywhere', !/羅盤|靈感/.test(written));
ok('the example has the starting prompts, in both', [[example, zh], [fs.readFileSync(`${SITE}example.json`, 'utf8'), en]].every(([t, w]) => JSON.parse(t as string).prompts.join() === (w as typeof en).startPrompts.join()));

// ---------- Which language it opens in ----------
const b = await chromium.launch({ args: ['--font-render-hinting=none'] });
const errs: string[] = [];
const open = async (locale: string, query = '', [width, height] = [1366, 900]) => {
  const c = await b.newContext({ locale, viewport: { width, height } }), p = await c.newPage();
  p.setDefaultTimeout(9000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + query);
  await p.waitForTimeout(300);
  return p;
};
const lang = (p: Page) => p.evaluate(() => document.documentElement.lang);
for (const [locale, query, wanted] of [
  ['zh-TW', '', 'zh-Hant'], ['zh-HK', '', 'zh-Hant'], ['zh-CN', '', 'en'], ['en-CA', '', 'en'], ['fr-FR', '', 'en'],
  ['en-US', '?lang=zh-Hant', 'zh-Hant'], ['zh-TW', '?lang=en', 'en'], ['en-US', '?lang=nothing', 'en'],
]) {
  const p = await open(locale, query);
  ok(`${locale} ${query} opens in ${wanted}`, (await lang(p)) === wanted && (await p.textContent('h1')) === (wanted === 'en' ? 'Mandala Compass' : '曼陀羅指南針'));
  await p.context().close();
}

const get = async (p: Page, id: string) => {
  await p.click('#export');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }), p.click(`#export-${id}`)]);
  const f = `${OUT}language-${id}`;
  await d.saveAs(f);
  return { name: d.suggestedFilename(), f };
};
const values = (p: Page) => p.evaluate(() => [...document.querySelectorAll('textarea')].map(t => `${t.id}=${t.value}`));

// ---------- A switch with words on the sheet ----------
{
  const p = await open('en-US');
  const before = await values(p);
  await p.fill('#centre', 'Slow down 慢慢來');
  await p.fill('#item-0-1', 'My own book');
  await p.fill('#prompt-0-2', 'My own prompt');
  await p.focus('#grip-0-0');
  await p.keyboard.press('ArrowRight'); // the first starting prompt goes to place 2
  await p.click('#style');
  await p.click('#lettering-journal');
  await p.keyboard.press('Escape');
  const mine = await values(p);
  await p.click('#language a:not([aria-current])');
  await p.waitForTimeout(300);
  const at = (id: string) => p.inputValue(id);
  ok('own words stay', (await at('#centre')) === 'Slow down 慢慢來' && (await at('#item-0-0')) === 'My own book' && (await at('#prompt-0-2')) === 'My own prompt');
  ok('starting prompts follow, also a moved one', (await at('#prompt-0-0')) === zh.startPrompts[1] && (await at('#prompt-0-1')) === zh.startPrompts[0] && (await at('#prompt-0-3')) === zh.startPrompts[3]);
  ok('empty title', (await p.getAttribute('#title', 'placeholder')) === zh.title && (await p.title()) === zh.name);
  ok('the address and the link', p.url().endsWith('?lang=zh-Hant') && (await p.textContent('#language [aria-current]')) === '中文');
  ok('the default font', (await p.evaluate(() => getComputedStyle(document.querySelector('.sheet')).fontFamily)).includes('clean'));
  await p.click('#style');
  ok('colours but no letterings', (await p.locator('[id^=theme-]').count()) === 8 && (await p.locator('[id^=lettering-]').count()) === 0);
  await p.keyboard.press('Escape');
  const { name, f } = await get(p, 'json');
  ok(`${name}, with the lettering chosen in English`, name.startsWith(zh.title) && JSON.parse(fs.readFileSync(f, 'utf8')).lettering === 'journal');
  for (let i = 0; i < 9; i++) if (await p.isEnabled('#undo')) await p.click('#undo');
  ok('undo stays in Chinese', (await values(p)).join() === before.join().replace(/=([^,=]+)/g, (all, t: string) => { const i = en.startPrompts.indexOf(t); return i < 0 ? all : `=${zh.startPrompts[i]}`; }));
  for (let i = 0; i < 9; i++) if (await p.isEnabled('#redo')) await p.click('#redo');
  await p.click('#language a:not([aria-current])');
  await p.waitForTimeout(300);
  ok('and back again, nothing changed', (await values(p)).join() === mine.join() && (await lang(p)) === 'en');
  ok('its lettering is back', (await p.evaluate(() => getComputedStyle(document.querySelector('.sheet')).fontFamily)).includes('journal'));
  ok('every English word is back', (await p.textContent('#guide')).includes('use the Clear button in the ⋯ menu for an empty sheet') && (await p.textContent('#export')) === 'Download' && (await p.getAttribute('#undo', 'aria-label')) === 'Undo');
  await p.context().close();
}

// ---------- The film at the bottom ----------
{
  const p = await open('en-US'), asked: string[] = [];
  p.on('request', r => { if (r.url().includes('/film/')) asked.push(r.url().split('/').pop()!); });
  const film = () => p.evaluate(() => { const v = document.querySelector<HTMLVideoElement>('#film')!; return { src: v.src.split('/').pop(), poster: v.poster.split('/').pop(), paused: v.paused, error: v.error?.message, loaded: v.readyState }; });
  const first = await film();
  ok(`the English film waits ${JSON.stringify(first)}`, first.src === 'en.mp4' && first.poster === 'en.jpg' && first.paused && first.loaded === 0);
  await p.click('#language a:not([aria-current])');
  await p.waitForTimeout(500);
  const next = await film();
  ok(`the Chinese film ${JSON.stringify(next)}`, next.src === 'zh-Hant.mp4' && next.poster === 'zh-Hant.jpg');
  ok(`only its picture is fetched ${asked}`, asked.join() === 'zh-Hant.jpg');
  for (const f of ['en', 'zh-Hant']) ok(`${f} is there`, ['mp4', 'jpg'].every(e => fs.existsSync(`${SITE}film/${f}.${e}`)));
  await p.context().close();
}

// ---------- Everything in Chinese ----------
await Promise.all([[1366, 900], [820, 1180], [390, 844], [320, 568]].map(async ([w, h]) => {
  const p = await open('zh-TW', '', [w, h]), wide = w >= 700;
  await p.screenshot({ path: `${OUT}zh-${w}-0.png`, fullPage: true });
  ok(`${w} opens an empty page without a warning`, !(await p.isEnabled('#undo')));
  const bar = await p.evaluate(() => {
    const at = (q: string) => document.querySelector(q).getBoundingClientRect(), l = at('#language'), t = at('#tagline'), a = at('.actions');
    return { inside: l.right <= innerWidth && l.left > t.right, apart: l.right <= a.left || l.top >= a.bottom, beside: Math.abs(at('h1').top + at('h1').height / 2 - a.top - a.height / 2) < 24 };
  });
  ok(`${w} the languages have their own place ${JSON.stringify(bar)}`, bar.inside && bar.apart && bar.beside);
  // Words in English that are meant to be: names, file types and the link to the English page
  const left = () => p.evaluate(() => {
    const said = [document.body.innerText, ...[...document.querySelectorAll('body *')].flatMap(n => ['aria-label', 'title', 'placeholder'].map(a => n.getAttribute(a) ?? ''))].join('\n');
    return [...new Set(said.match(/[A-Za-z]{2,}/g))].filter(t => !/^(English|JSON|PDF|PNG|SVG|Markdown|AI|iPad|Letter|Podcast|Doris|Huang|MIT)$/.test(t));
  });
  await p.click('#export');
  ok(`${w} no English left ${await left()}`, !(await left()).length);
  await p.screenshot({ path: `${OUT}zh-${w}-1.png` });
  await p.keyboard.press('Escape');
  await p.click('#style');
  await p.screenshot({ path: `${OUT}zh-${w}-2.png` });
  await p.keyboard.press('Escape');
  await p.click('#example');
  await p.waitForTimeout(400);
  ok(`${w} example ${await p.textContent('#toast span')}`, (await p.inputValue('#centre')) === '自在過日子');
  await p.click('#toast button');
  await p.screenshot({ path: `${OUT}zh-${w}-3.png`, fullPage: true });
  if (wide) {
    const cut = await p.evaluate(() => [...document.querySelectorAll<HTMLTextAreaElement>('.cell textarea')].filter(t => t.scrollHeight > t.clientHeight + 1).map(t => t.id));
    ok(`${w} nothing cut ${cut}`, !cut.length);
    await p.click('#name-1');
    await p.screenshot({ path: `${OUT}zh-${w}-4.png` });
    await p.click('#zoom');
  } else await p.click('#open-1');
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${OUT}zh-${w}-5.png` });
  ok(`${w} nothing off the side`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.click('#back');
  await p.click('#language a:not([aria-current])');
  await p.waitForTimeout(500);
  ok(`${w} an untouched example changes along`, (await p.inputValue('#centre')) === 'Live with ease' && (await p.inputValue('#name-0')) === 'Rest & play');
  await p.fill('#centre', 'My own');
  await p.click('#language a:not([aria-current])');
  await p.waitForTimeout(500);
  ok(`${w} a changed one keeps its words`, (await p.inputValue('#centre')) === 'My own' && (await p.inputValue('#name-0')) === 'Rest & play');
  await p.context().close();
}));

// ---------- Downloads ----------
{
  const p = await open('zh-TW');
  await p.click('#example');
  await p.waitForTimeout(400);
  for (const [id, end] of [['pdf', '.pdf'], ['pen', ' 手寫版.pdf'], ['png', '.png'], ['svg', '.svg'], ['md', '.md']]) {
    const { name, f } = await get(p, id);
    ok(`${name}: ${await p.textContent('#toast span')}`, name.startsWith('範例：自在的一年 ') && name.endsWith(end));
    if (end.endsWith('pdf')) {
      const text = execFileSync('pdftotext', [f, '-']).toString().replace(/\s+/g, '');
      ok(`${id} words, credit and language`, text.includes('曼陀羅指南針©2026DorisHuang') && text.includes('書蟲出沒') && fs.readFileSync(f, 'latin1').includes('/Lang (zh-Hant)'));
      const fonts = execFileSync('pdffonts', [f]).toString();
      ok(`${id} Traditional Chinese font`, /NotoSansTC/.test(fonts) && !/NotoSans(SC|JP|KR)/.test(fonts));
    }
    if (id === 'md') {
      const text = fs.readFileSync(f, 'utf8');
      ok('Markdown in Chinese', text.includes('曼陀羅指南針') && text.includes('## 方向 1：休息玩樂') && text.includes('- **書蟲出沒：** 讀二十分鐘小說'));
    }
  }
  await p.context().close();
}
ok(`no errors ${errs}`, !errs.length);
await finish(b);
