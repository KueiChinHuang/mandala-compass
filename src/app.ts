// Starts the page: chooses the layout, and joins the buttons in index.html to what they do. Each part is in parts/.
import { $, the } from './dom.js';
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
import { APP_NAME } from './settings.js';
import { store } from './store.js';

const WIDE = 700; // pixels; the full chart from here on, and the phone layout below. The same width as in style.css.
const TALL = 1000; // below this the chart gets taller cells, for upright tablets
const app = the('app');

// ---------- Layout ----------
store.wide = innerWidth >= WIDE; // always set before drawing, because every part looks at it
const dress = () => { app.className = `${!store.wide ? 'narrow' : innerWidth < TALL ? 'wide tall' : 'wide'}${store.doc.large ? ' large' : ''}`; };
store.on('style', dress);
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
addEventListener('resize', () => {
  closePanel();
  if (innerWidth === width) return;
  width = innerWidth;
  if ((innerWidth >= WIDE) !== store.wide) {
    const id = document.activeElement?.id;
    store.wide = innerWidth >= WIDE;
    store.draw();
    if (id) $(id)?.focus();
  } else if (store.wide) { dress(); store.fit(); }
});

// iPhones and iPads zoom in on small text fields; this stops that and still allows pinching.
if (/iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
  document.querySelector<HTMLMetaElement>('meta[name=viewport]')!.content += ', maximum-scale=1';

// ---------- The browser tab ----------
const nameTab = () => {
  const name = store.doc.title.trim();
  document.title = name ? `${name} – ${APP_NAME}` : APP_NAME;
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

// ---------- Start ----------
document.querySelector('h1')!.textContent = APP_NAME;
store.draw();
void document.fonts.ready.then(() => store.fit());
