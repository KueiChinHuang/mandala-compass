// <area-panel>: the controls for the selected area, in that area's colour. Only what acts on the area goes here.
import { $, el, grow, tint } from '../dom.js';
import { store } from '../store.js';
import { freeSwitch } from './controls.js';
import { Part } from './part.js';

export class AreaPanel extends Part {
  private shown = '';

  protected connected(signal: AbortSignal): void {
    store.on('draw', () => { this.shown = ''; this.show(); }, signal);
    for (const event of ['words', 'select'] as const) store.on(event, () => this.show(), signal);
  }
  private show(): void {
    if (!store.wide) return; // a phone has these beside each area
    const { sel: { area }, open } = store;
    const now = JSON.stringify([area, open, area !== null && [store.title(area), store.area(area).free]]);
    if (now === this.shown) return;
    this.shown = now;
    if (area === null) { this.replaceChildren(); return; }
    const name = store.title(area);
    this.replaceChildren(tint(el('div', { className: 'panel', role: 'group', 'aria-label': `Selected area: ${name}` },
      el('b', { textContent: name, title: name }),
      freeSwitch(area),
      open === null ? this.larger(area) : null,
      this.moves(area)), area));
  }
  private larger(i: number): HTMLElement {
    return el('button', { type: 'button', id: 'larger', title: 'Open larger', 'aria-label': 'Open larger', on: { click: () => store.go(i) } },
      grow(), el('span', { textContent: 'Open larger' }));
  }
  private moves(i: number): HTMLElement {
    const b = (by: number, sign: string, word: string) => el('button', {
      type: 'button', id: `move-area-${by}`, className: 'arrow', disabled: i + by < 0 || i + by > 7, textContent: sign, title: word, 'aria-label': `Move area ${word.toLowerCase()}`,
      on: {
        pointerdown: e => { if (e.pointerType === 'mouse') e.preventDefault(); }, // the focus stays where someone writes
        click: () => { store.move(i, null, by); $(`move-area-${by}`)?.focus(); },
      },
    });
    return el('span', { className: 'move' }, el('span', { textContent: 'Move' }), b(-1, '←', 'Earlier'), b(1, '→', 'Later'));
  }
}
customElements.define('area-panel', AreaPanel);
