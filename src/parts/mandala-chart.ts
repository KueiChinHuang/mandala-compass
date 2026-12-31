// <mandala-chart>: the full chart, for computers and tablets, or one of its areas larger.
import { $, el, grow, the, tint } from '../dom.js';
import { words } from '../language.js';
import { PLACES } from '../settings.js';
import { store } from '../store.js';
import { credit, steps } from './controls.js';
import { centreField, fieldsOf, freeField, invite, itemField, nameField, promptField, rename, titleField, type Watch } from './fields.js';
import { fit, promptIn, textHeight, textWidth, wordsIn } from './fit.js';
import { grip } from './moving.js';
import { Part } from './part.js';

const HANDLE = 25; // pixels that the dots take in the corner of a cell

export class MandalaChart extends Part {
  protected connected(signal: AbortSignal): void {
    store.on('words', of => { for (const t of fieldsOf(of)) fit(t); rename(); this.nameAreas(); this.placeNote(); }, signal);
    store.on('style', () => this.fitAll(), signal);
    store.on('fit', () => this.fitAll(), signal);
    store.on('select', () => this.mark(), signal);
    store.on('go', from => {
      (store.open === null ? $(`grow-${from}`) : $('edit-title'))?.focus({ preventScroll: true });
      the('app').scrollIntoView({ block: 'start' });
    }, signal);
  }

  draw(): void {
    const { open } = store, sheet = el('div', { className: 'sheet' });
    if (open === null) sheet.append(tint(el('div', { className: 'cell title' }, titleField(this.picks(null))), 'centre'), this.whole(), credit());
    else sheet.append(el('div', { className: 'chart one' }, this.block(open, true)));
    this.replaceChildren(...(open === null ? [] : [steps(open, words.areaOf8(open + 1), words.wholeChart)]), el('div', { className: 'frame' }, sheet));
    this.mark();
    this.fitAll();
  }
  private whole(): HTMLElement {
    const blocks = Array<HTMLElement>(9), middle = Array<HTMLElement>(9);
    const first = store.doc.areas.findIndex(a => !a.free);
    middle[4] = tint(el('div', { className: 'cell centre' }, centreField(this.picks(null))), 'centre');
    PLACES.forEach((p, i) => {
      middle[p] = tint(el('div', { className: 'cell name', data: { kind: 'area', at: i } }, nameField(i, this.picks(i), '-twin'), grip(i, null, '-twin')), i);
      blocks[p] = this.block(i, i === first);
    });
    blocks[4] = el('div', { className: 'block', role: 'group', 'aria-label': words.centreLabel }, ...middle);
    return el('div', { className: 'chart' }, ...blocks);
  }
  private block(i: number, tabbable: boolean): HTMLElement { // tabbable: the Tab key visits the shared titles here, and so only once
    const { free } = store.area(i);
    const name = el('div', { className: 'cell name' }, nameField(i, this.picks(i)));
    if (store.open === null) name.append(
      el('button', { type: 'button', id: `grow-${i}`, className: 'grip grow', title: words.zoomIn, 'aria-label': words.zoomInOn(store.title(i)), on: { click: () => store.go(i) } }, grow()),
      grip(i, null));
    const block = tint(el('div', { className: `block${free ? ' free' : ''}`, role: 'group', 'aria-label': store.title(i), data: { kind: 'area', at: i } }), i);
    if (free) { block.append(name, el('div', { className: 'cell' }, freeField(i, this.picks(i)))); return block; }
    const cells = Array<HTMLElement>(9);
    cells[4] = name;
    PLACES.forEach((p, k) => { cells[p] = this.cell(i, k, tabbable); });
    block.append(...cells);
    return block;
  }
  private nameAreas(): void { // for screen readers, in the person's own words
    for (const b of this.querySelectorAll('.block[data-kind]')) b.setAttribute('aria-label', store.title(Number((b as HTMLElement).dataset.at)));
    for (const b of this.querySelectorAll('.grow')) b.setAttribute('aria-label', words.zoomInOn(store.title(Number(b.id.slice(5)))));
  }
  private cell(i: number, k: number, tabbable: boolean): HTMLElement {
    const prompt = promptField(i, k, {
      focus: () => { store.select(i, k); this.share(i, k); },
      blur: () => this.unshare(),
      input: () => this.inviteAgain(k),
    });
    prompt.className = 'prompt';
    prompt.tabIndex = tabbable ? 0 : -1;
    const item = itemField(i, k, {
      focus: () => { store.select(i, k); this.showHint(item); },
      blur: () => this.hideHint(),
      input: () => this.showHint(item),
    });
    return el('div', { className: 'cell item', data: { kind: 'prompt', at: k } }, prompt, item, grip(i, k));
  }
  private picks(area: number | null): Watch { return { focus: () => store.select(area, null) }; }

  private mark(): void {
    for (const b of this.querySelectorAll<HTMLElement>('.block[data-kind]')) b.classList.toggle('sel', Number(b.dataset.at) === store.sel.area);
  }
  private fitAll(): void {
    for (const t of this.querySelectorAll<HTMLTextAreaElement>('.cell textarea:not(.prompt)')) fit(t);
    this.placeNote();
  }

  // ---------- The hint in an empty cell ----------
  // A cell says something else once its prompt has words, or has none any more
  private inviteAgain(k: number): void {
    for (const t of this.querySelectorAll<HTMLTextAreaElement>(`[id^=item-][id$="-${k}"]`)) { delete t.dataset.hint; t.placeholder = invite(k); fit(t); }
  }
  // In a small cell the hint has its own little note under the cell, only while someone is there and hasn't written yet
  private showHint(t: HTMLTextAreaElement): void {
    this.hideHint();
    const text = !t.value && t.dataset.hint;
    if (!text) return;
    const note = el('div', { className: 'hint', textContent: text }), sheet = t.closest<HTMLElement>('.sheet')!;
    sheet.append(note);
    const c = t.parentElement!.getBoundingClientRect(), s = sheet.getBoundingClientRect();
    note.style.top = `${c.bottom - s.top + 4}px`;
    note.style.left = `${Math.min(c.left - s.left, s.width - note.offsetWidth - 8)}px`;
  }
  private hideHint(): void { this.querySelector('.hint')?.remove(); }

  // ---------- Shared titles ----------
  // While one is edited, show that it is the same one in every area
  private share(i: number, k: number): void {
    this.unshare();
    for (const c of this.querySelectorAll(`[data-kind="prompt"][data-at="${k}"]`)) c.classList.add('shared');
    if (store.open === null) return; // the colour shows it on the chart; with one area open, the others are out of sight
    $(`prompt-${i}-${k}`)?.parentElement?.append(el('div', { className: 'tip', textContent: words.changesEverywhere }));
    this.placeNote();
  }
  private unshare(): void {
    for (const c of this.querySelectorAll('.shared')) c.classList.remove('shared');
    this.querySelector('.tip')?.remove();
  }
  // The note stays inside the title's own cell, clear of anything written: beside the title, or just under the writing.
  // A small cell with no room left goes without it; the lit titles still show what changes.
  private placeNote(): void {
    const note = this.querySelector<HTMLElement>('.tip'), cell = note?.parentElement, head = cell && promptIn(cell);
    if (!note || !cell || !head) return;
    const text = wordsIn(cell), style = getComputedStyle(head);
    const w = note.offsetWidth, h = note.offsetHeight, side = parseFloat(style.paddingLeft);
    const oneLine = textHeight(head) < parseFloat(style.lineHeight) * 1.5;
    const beside = oneLine && side + textWidth(head) + 10 + w + side <= cell.clientWidth;
    const top = beside ? (head.offsetHeight - h) / 2 : (text.value ? text.offsetTop + parseFloat(getComputedStyle(text).paddingTop) + textHeight(text) : head.offsetHeight) + 4;
    const room = beside || (side + w + 3 <= cell.clientWidth && top + h + 3 <= cell.clientHeight && (top + h <= cell.clientHeight - HANDLE || side + w <= cell.clientWidth - HANDLE));
    const flip = style.direction === 'rtl'; // right-to-left titles start at the other side
    note.style.top = `${top}px`;
    note.style[beside === flip ? 'left' : 'right'] = `${side}px`;
    note.style[beside === flip ? 'right' : 'left'] = 'auto';
    note.style.visibility = room ? 'visible' : 'hidden';
  }
}
customElements.define('mandala-chart', MandalaChart);
