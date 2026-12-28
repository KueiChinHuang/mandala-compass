// Paints the sheet's colours and lettering onto the page, as the CSS variables that style.css uses.
import { TONES } from './dom.js';
import { LETTERINGS, letteringOf, type Lettering } from './letterings.js';
import { store } from './store.js';
import { themeOf } from './themes.js';

const root = document.documentElement.style;

// Each font is known from the start, but its file loads only when something is first written in it.
export const family = (l: Lettering): string => `"Sheet ${l.id}"`;
for (const l of LETTERINGS)
  for (const [weight, file] of [['400', l.regular], ['600', l.bold]] as const)
    document.fonts.add(new FontFace(`Sheet ${l.id}`, `url(${new URL(`fonts/${file}.ttf`, import.meta.url)})`, { weight, display: 'swap' }));

function paintTheme(): void {
  const { areas, centre } = themeOf(store.doc.theme);
  for (const [place, c] of [['centre', centre], ...areas.entries()] as const)
    for (const k of TONES) root.setProperty(`--${place}-${k}`, c[k] ?? (k === 'mark' ? c.strong : 'transparent'));
}

let lettered: string | undefined;
async function paintLettering(): Promise<void> {
  const now = store.doc.lettering;
  if (lettered === now) return;
  lettered = now;
  const lettering = letteringOf(now), f = family(lettering);
  root.setProperty('--lettering', f);
  root.setProperty('--extra', `${lettering.extra ?? 0}em`);
  await Promise.allSettled(['400', '600'].map(w => document.fonts.load(`${w} 16px ${f}`)));
  if (now === store.doc.lettering) store.fit();
}

export function paint(): void {
  paintTheme();
  void paintLettering();
}
store.on('style', paint);
