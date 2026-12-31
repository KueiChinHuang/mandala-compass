// <area-panel>: the controls for the selected area, in that area's colour. Only what acts on the area goes here.
import { el, grow, tint } from '../dom.js';
import { words } from '../language.js';
import { store } from '../store.js';
import { shapeChoice } from './controls.js';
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
    this.replaceChildren(tint(el('div', { className: 'panel', role: 'group', 'aria-label': words.selected(name) },
      el('b', { textContent: name, title: name }),
      shapeChoice(area),
      open === null ? this.zoom(area) : null), area));
  }
  private zoom(i: number): HTMLElement {
    return el('button', { type: 'button', id: 'zoom', title: words.zoomIn, 'aria-label': words.zoomIn, on: { click: () => store.go(i) } },
      grow(), el('span', { textContent: words.zoomIn }));
  }
}
customElements.define('area-panel', AreaPanel);
