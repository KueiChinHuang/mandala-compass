// Starts the page: chooses the layout, and joins the buttons in index.html to what they do. Each part is in parts/.
import { $, say, the } from './dom.js';
import './glide.js';
import { language, LANGUAGES, setLanguage, showWords, words, type Language } from './language.js';
import { paint } from './look.js';
import { openExample, openFile } from './opening.js';
import './parts/area-panel.js';
import type { ClearDialog } from './parts/clear-dialog.js';
import './parts/clear-dialog.js';
import './parts/download-menu.js';
import './parts/history-buttons.js';
import { MandalaChart } from './parts/mandala-chart.js';
import { MandalaList } from './parts/mandala-list.js';
import './parts/style-picker.js';
import { closePanel } from './popover.js';
import { store } from './store.js';

// The phone layout, also for a phone on its side and a computer zoomed in to about 200%. The same words as in style.css.
const PHONE = matchMedia('(max-width: 699.98px), (max-width: 999.98px) and (max-height: 499.98px)');
const TALL = 1000; // below this the chart gets taller cells, for upright tablets
const app = the('app');

// ---------- Layout ----------
store.wide = !PHONE.matches; // always set before drawing, because every part looks at it
const dress = () => { app.className = !store.wide ? 'narrow' : innerWidth < TALL ? 'wide tall' : 'wide'; };
store.on('draw', () => {
  const y = scrollY;
  closePanel();
  dress();
  paint();
  // The Style button is outside the sheet: in the bar, or above the small chart on a phone
  if (store.wide) document.querySelector('.bar')!.append(the('look')); else app.before(the('look'));
  const Layout = store.wide ? MandalaChart : MandalaList;
  let sheet = app.firstElementChild;
  if (!(sheet instanceof Layout)) {
    sheet = new Layout();
    app.replaceChildren(sheet);
  }
  (sheet as MandalaChart | MandalaList).draw();
  the('about').hidden = !store.wide && store.open !== null; // not while writing in one area on a phone
  scrollTo(0, y);
});

let width = innerWidth;
const adapt = () => {
  closePanel();
  if (innerWidth === width && PHONE.matches !== store.wide) return;
  width = innerWidth;
  if (PHONE.matches === store.wide) {
    const id = document.activeElement?.id;
    store.wide = !PHONE.matches;
    store.draw();
    if (id) $(id)?.focus();
  } else if (store.wide) { dress(); store.fit(); }
};
addEventListener('resize', adapt);
PHONE.addEventListener('change', adapt); // Firefox and Safari know this only after the resize

// iPhones and iPads zoom in on small text fields; this stops that and still allows pinching.
if (/iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
  document.querySelector<HTMLMetaElement>('meta[name=viewport]')!.content += ', maximum-scale=1';

// ---------- Keyboard ----------
// The bar covers a strip of the window. When a key moves the focus to something under it, the page scrolls it clear.
const clearOfBar = (n: Element) => {
  const { top, bottom, height } = n.getBoundingClientRect(), bar = document.querySelector('.bar')!.getBoundingClientRect(), space = 10;
  const box = n.closest('[data-kind]');
  const gliding = box ? new DOMMatrix(getComputedStyle(box).transform).m42 : 0; // how far it still is from its place
  const from = (store.wide ? Math.max(0, bar.bottom) : 0) + space, to = (!store.wide && bar.height ? bar.top : innerHeight) - space;
  if (top - gliding < from || height > to - from) scrollBy(0, top - gliding - from);
  else if (bottom - gliding > to) scrollBy(0, bottom - gliding - to);
};
// It listens before the parts do, to know where the focus was. The space bar presses a button when it comes up.
for (const type of ['keydown', 'keyup'] as const) addEventListener(type, e => {
  if (e.ctrlKey || e.metaKey) return; // undo and redo leave the page where it is
  const before = document.activeElement;
  requestAnimationFrame(() => {
    const now = document.activeElement;
    if (now && now !== before && the('app').contains(now)) clearOfBar(now);
  });
}, true);

// ---------- The browser tab ----------
const nameTab = () => {
  const name = store.doc.title.trim();
  document.title = name ? `${name} – ${words.name}` : words.name;
};
store.on('draw', nameTab);
store.on('words', nameTab);

addEventListener('beforeunload', e => { if (store.changed) { e.preventDefault(); e.returnValue = true; } });

// ---------- Buttons ----------
the('example').addEventListener('click', () => void openExample());

const file = the<HTMLInputElement>('file');
for (const id of ['import-json', 'more-import']) the(id).addEventListener('click', () => file.click());
file.addEventListener('change', () => {
  const chosen = file.files?.[0];
  file.value = ''; // so the same file can be chosen again
  if (chosen) void openFile(chosen);
});
for (const id of ['clear-open', 'more-clear']) the(id).addEventListener('click', () => document.querySelector<ClearDialog>('clear-dialog')!.open());

// ---------- Language ----------
// A link for each language, in that language. It changes the open page, so nothing people wrote is lost.
const links = [...the('language').querySelectorAll('a')];
const markLink = () => { for (const a of links) if (a.lang === language.code) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); };
async function change(next: Language): Promise<void> {
  const example = store.text === store.example;
  setLanguage(next);
  markLink();
  the('toast').hidden = true; // it is in the language before
  store.translate();
  if (example) await openExample(true);
}
for (const a of links) a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // opens the link in a new tab or window
  e.preventDefault();
  const next = LANGUAGES.find(l => l.code === a.lang)!;
  if (next === language) return;
  // One page fades into the other, where the browser can and the person doesn't mind movement
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition) void change(next); else document.startViewTransition(() => change(next));
  // So the address can be shared or kept. A page shown inside another one may not change it, and works without.
  try { history.replaceState(null, '', a.href); } catch { /* the link still works */ }
  say(next.words.language);
});

// ---------- Start ----------
showWords();
markLink();
store.draw();
void document.fonts.ready.then(() => store.fit());
