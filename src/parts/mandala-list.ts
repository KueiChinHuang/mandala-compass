// <mandala-list>: the layout for phones. A small chart to look at, then a list of areas or titles, or one area to write in.
import { $, el, tint } from '../dom.js';
import { DEFAULT_TITLE, PLACES, WORD } from '../settings.js';
import { store, type Tab } from '../store.js';
import { credit, shapeChoice, steps } from './controls.js';
import { centreField, freeField, itemField, nameField, promptField, rename, titleField } from './fields.js';
import { grip } from './moving.js';
import { Part } from './part.js';

export class MandalaList extends Part {
  private readonly heading = tint(el('div', { className: 'cell title', id: 'preview-title', dir: 'auto' }), 'centre');
  private readonly chart = el('div', { className: 'chart', id: 'preview' });

  protected connected(signal: AbortSignal): void {
    store.on('words', () => { this.preview(); rename(); }, signal);
    store.on('go', () => {
      const h = store.open === null ? $(`tab-${store.tab}`) : $('edit-title');
      h?.focus({ preventScroll: true });
      h?.closest('.tabs, .steps')?.scrollIntoView({ block: 'start' });
    }, signal);
  }

  draw(): void {
    const { open } = store;
    this.replaceChildren(
      el('div', { className: 'frame' }, el('div', { className: 'sheet' }, this.heading, this.chart, credit())),
      el('section', { className: 'edit' }, ...(open === null ? this.everything() : this.oneArea(open))));
    this.preview();
  }

  // ---------- The small chart ----------
  private preview(): void {
    const { doc, open } = store;
    const cell = (kind: string, text: string) => el('div', { className: `cell ${kind}`, dir: 'auto', textContent: text });
    const blocks = Array<HTMLElement>(9), middle = Array<HTMLElement>(9);
    this.heading.textContent = doc.title.trim() || DEFAULT_TITLE;
    middle[4] = tint(cell('centre', doc.centre), 'centre');
    doc.areas.forEach((a, i) => {
      const place = PLACES[i]!;
      middle[place] = tint(cell('name', a.name), i);
      const b = tint(el('button', { type: 'button', id: `see-${i}`, className: `block${a.free ? ' free' : ''}${open === i ? ' on' : ''}`, 'aria-label': `Edit ${store.title(i)}`, on: { click: () => store.go(i) } }), i);
      blocks[place] = b;
      if (a.free) { b.append(cell('name', a.name), cell('', a.freeText)); return; }
      const cells = Array<HTMLElement>(9);
      cells[4] = cell('name', a.name);
      PLACES.forEach((p, k) => {
        const c = cell('item', a.items[k]!), prompt = store.prompt(k);
        if (prompt.trim()) c.prepend(el('b', { textContent: prompt }));
        cells[p] = c;
      });
      b.append(...cells);
    });
    blocks[4] = el('button', { type: 'button', id: 'see-centre', className: 'block', 'aria-label': 'All areas', on: { click: () => store.go(null, 'areas') } }, ...middle);
    this.chart.replaceChildren(...blocks);
  }

  // ---------- Under it ----------
  private everything(): HTMLElement[] {
    const { tab } = store;
    const button = (id: Tab, text: string) => el('button', { type: 'button', id: `tab-${id}`, role: 'tab', 'aria-selected': String(tab === id), 'aria-controls': 'tab-panel', tabIndex: tab === id ? 0 : -1, textContent: text, on: { click: () => store.go(null, id) } });
    return [
      el('div', { className: 'tabs', role: 'tablist', on: { keydown: e => { if (/^Arrow(Left|Right)$/.test(e.key)) store.go(null, tab === 'areas' ? 'prompts' : 'areas'); } } },
        button('areas', 'Your areas'), button('prompts', `Your ${WORD.many}`)),
      el('div', { id: 'tab-panel', className: 'edit', role: 'tabpanel', 'aria-labelledby': `tab-${tab}` }, ...(tab === 'areas' ? this.areas() : this.prompts())),
    ];
  }
  private areas(): HTMLElement[] {
    return [
      el('h2', { textContent: 'Title' }), el('div', { className: 'field' }, titleField()),
      el('h2', { textContent: 'Centre' }), el('div', { className: 'field' }, centreField()),
      el('h2', { textContent: '8 areas' }),
      ...store.doc.areas.map((_, i) => tint(el('div', { className: 'card name', data: { kind: 'area', at: i } },
        grip(i, null), nameField(i), this.upDown(i, null),
        el('button', { type: 'button', id: `open-${i}`, className: 'open', textContent: 'Write in this area', 'aria-label': `Write in this area: ${store.title(i)}`, on: { click: () => store.go(i) } })), i)),
    ];
  }
  private prompts(): HTMLElement[] {
    return [
      el('p', { className: 'note', textContent: 'The same in every area. When one moves, what you wrote under it moves too.' }),
      ...store.doc.prompts.map((_, k) => el('div', { className: 'card plain', data: { kind: 'prompt', at: k } }, grip(null, k), promptField(null, k), this.upDown(null, k))),
    ];
  }
  private oneArea(i: number): HTMLElement[] {
    const { free, items } = store.area(i);
    const card = (...inside: HTMLElement[]) => tint(el('div', { className: 'card solo' }, ...inside), i);
    const top = [steps(i, `Area ${i + 1}`, 'All areas'), tint(el('div', { className: 'this-area' }, el('div', { className: 'card name solo' }, nameField(i)), shapeChoice(i)), i)];
    if (free) {
      const field = freeField(i);
      field.className = 'big';
      return [...top, card(field)];
    }
    return [...top, ...items.map((_, k) => card(this.label(i, k), itemField(i, k))),
      el('button', { type: 'button', id: 'edit-prompts', textContent: `Change or reorder the ${WORD.many}`, on: { click: () => store.go(null, 'prompts') } })];
  }
  // The prompt over a space to write in, or a way to add one
  private label(i: number, k: number): HTMLElement {
    const prompt = store.prompt(k);
    if (prompt.trim()) return el('label', { htmlFor: `item-${i}-${k}`, textContent: prompt });
    return el('button', { type: 'button', id: `add-${k}`, className: 'add', textContent: WORD.add, on: { click: () => { store.go(null, 'prompts'); $(`prompt-null-${k}`)?.focus(); } } });
  }
  private upDown(area: number | null, item: number | null): HTMLElement {
    const at = item ?? area ?? 0, what = item === null ? store.title(at) : store.promptName(item);
    const id = (place: number, by: number) => (item === null ? `go-${place}-name-${by}` : `go-${area}-${place}-${by}`);
    const b = (by: number, sign: string, word: string) => el('button', { type: 'button', id: id(at, by), disabled: at + by < 0 || at + by > 7, textContent: sign, 'aria-label': `Move ${what} ${word}`,
      on: { click: () => { store.move(area, item, by); $(id(at + by, by))?.focus(); } } });
    return el('div', { className: 'moves' }, b(-1, '↑', 'up'), b(1, '↓', 'down'));
  }
}
customElements.define('mandala-list', MandalaList);
