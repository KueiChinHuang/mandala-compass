// <style-picker>: the Style button, and the colours and letterings it opens.
// It stands outside the sheet, because the sheet shows only what the files will show.
import { $, el, tint, the } from '../dom.js';
import { LETTERINGS } from '../letterings.js';
import { family } from '../look.js';
import { closePanel, isOpen, openPanel } from '../popover.js';
import { PLACES } from '../settings.js';
import { store } from '../store.js';
import { THEMES, type Theme, type Tones } from '../themes.js';
import { Part } from './part.js';

// A small chart: the middle and the 8 areas, on the colour of the cells
function swatch(t: Theme): HTMLElement {
  const dot = (c: Pick<Tones, 'strong' | 'edge'>) => { const i = el('i'); i.style.background = c.strong; i.style.borderColor = c.edge ?? 'transparent'; return i; };
  const dots = Array<HTMLElement>(9);
  dots[4] = dot({ strong: t.centre.light, edge: t.centre.strong });
  t.areas.forEach((c, i) => { dots[PLACES[i]!] = dot(c); });
  const s = el('span', { className: 'swatch', 'aria-hidden': 'true' }, ...dots);
  s.style.background = t.areas[0]!.light;
  return s;
}
function letters(font: string): HTMLElement {
  const s = el('span', { className: 'letters', 'aria-hidden': 'true', textContent: 'Aa' });
  s.style.fontFamily = font;
  return s;
}
function choice(part: 'theme' | 'lettering', x: { id: string; name: string }, look: HTMLElement, spoken: string): HTMLElement {
  return el('button', { type: 'button', id: `${part}-${x.id}`, 'aria-pressed': String(x.id === store.doc[part]), on: { click: e => {
    store.setStyle(part, x.id, spoken);
    for (const b of e.currentTarget.parentElement!.parentElement!.querySelectorAll(`[id^=${part}-]`)) b.setAttribute('aria-pressed', String(b === e.currentTarget));
  } } }, look, x.name);
}
// Regular or larger words. The boxes on the page grow with them; the downloads stay the same.
function size(on: boolean): HTMLElement {
  return el('button', { type: 'button', id: `words-${on ? 'larger' : 'regular'}`, 'aria-pressed': String(on === store.doc.large), textContent: on ? 'Larger' : 'Regular', on: { click: e => {
    store.setLarge(on);
    for (const b of e.currentTarget.parentElement!.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
  } } });
}
const row = (name: string, buttons: HTMLElement[]) => [el('span', { textContent: name }), el('div', {}, ...buttons)];

export class StylePicker extends Part {
  protected connected(signal: AbortSignal): void {
    const button = this.find('#style');
    if (!button.querySelector('i')) button.prepend(...[0, 2, 5].map(i => tint(el('i'), i))); // three of the sheet's colours
    button.addEventListener('click', () => { if (isOpen(button)) closePanel(true); else this.open(button); }, { signal });
  }
  private open(button: HTMLElement): void {
    const rows = [...new Set(THEMES.map(t => t.row))];
    const box = el('div', { className: 'pop styles', role: 'group', 'aria-label': 'Style' },
      ...rows.flatMap(r => row(r, THEMES.filter(t => t.row === r).map(t => choice('theme', t, swatch(t), `${t.name} colours`)))),
      ...row('Lettering', LETTERINGS.map(l => choice('lettering', l, letters(family(l)), `${l.name} lettering`))),
      el('div', { className: 'size', role: 'group', 'aria-label': 'Size of the words' }, el('span', { textContent: 'Words' }), size(false), size(true)));
    this.append(box);
    // On a phone, under the small chart, so it stays in view while the style changes
    if (!store.wide) box.style.top = `${the('app').querySelector('.frame')!.getBoundingClientRect().bottom - this.getBoundingClientRect().top + 6}px`;
    openPanel(button, box, () => box.remove());
    $(`theme-${store.doc.theme}`)?.focus({ preventScroll: true });
    if (!store.wide) box.scrollIntoView({ block: 'nearest' });
  }
}
customElements.define('style-picker', StylePicker);
