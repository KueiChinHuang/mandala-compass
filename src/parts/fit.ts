// Makes long text a little smaller, so it fits its cell on the full chart.
import { el } from '../dom.js';
import { words } from '../language.js';
import type { Field } from './fields.js';

const SMALLEST = 9, SMALLEST_HINT = 11; // pixels
const WHOLE = 0.8; // how much smaller a text may get only to keep a long word in one piece
const NARROW = 110; // pixels; a hint in a cell below this width opens under it instead

const px = (length: string): number => parseFloat(length);

// Text is measured outside its field, so typing and undo are not disturbed
const ruler = el('div', { className: 'ruler', 'aria-hidden': 'true' });
document.body.append(ruler);

// How tall a text is at its field's width
export function textHeight(t: Field): number {
  const c = getComputedStyle(t);
  for (const k of ['fontFamily', 'fontSize', 'letterSpacing', 'lineHeight'] as const) ruler.style[k] = c[k];
  ruler.style.fontWeight = t.value ? c.fontWeight : getComputedStyle(t, '::placeholder').fontWeight || c.fontWeight;
  ruler.style.width = `${t.clientWidth - px(c.paddingLeft) - px(c.paddingRight)}px`;
  ruler.textContent = (t.value || t.placeholder).replace(/\n$/, '\n ');
  return ruler.offsetHeight;
}
// How wide it is on one line
export function textWidth(t: Field): number {
  textHeight(t);
  ruler.style.width = 'max-content';
  return ruler.offsetWidth;
}

// Chinese and Japanese have no spaces: a line may end after almost any character, so each counts as a word of its own
const BETWEEN_WORDS = /\s+|(?=[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Bopomofo}\uFF00-\uFFEF])|(?<=[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Bopomofo}\uFF00-\uFFEF])/u;
// Whether a word is too long for its line, so that it would be cut in two
const pen = document.createElement('canvas').getContext('2d')!;
function wordBreaks(t: Field): boolean {
  const c = getComputedStyle(t);
  pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
  const room = t.clientWidth - px(c.paddingLeft) - px(c.paddingRight);
  return [...new Set(t.value.split(BETWEEN_WORDS))].some(word => pen.measureText(word).width > room);
}

export const promptIn = (cell: Element): Field | null => cell.querySelector<Field>('.prompt');
export const wordsIn = (cell: Element): Field => cell.querySelector<Field>('textarea:not(.prompt)')!;

export function fit(t: Field): void {
  const cell = t.closest<HTMLElement>('.cell');
  if (!cell) return;
  const head = promptIn(cell), field = wordsIn(cell);
  const middle = cell.matches('.name, .centre, .title');
  const over = (): boolean => {
    if (middle) return textHeight(t) > cell.clientHeight - 4;
    if (head) { head.style.height = '0'; head.style.height = `${Math.min(head.scrollHeight, cell.clientHeight * 0.6)}px`; }
    return field.scrollHeight > field.clientHeight + 1 || (!!head && head.scrollHeight > head.clientHeight + 1);
  };
  cell.style.removeProperty('--fs');
  const hint = middle || field.value ? '' : field.dataset.hint ?? field.placeholder;
  delete field.dataset.hint;
  if (hint) field.placeholder = ''; // it is only seen for a moment, so it never makes the words around it smaller
  const base = px(getComputedStyle(field).fontSize), written = middle ? t : field;
  let size = base;
  const resize = (to: number) => { size = to; cell.style.setProperty('--fs', `${to}px`); };
  while (over() && size > SMALLEST) resize(Math.max(SMALLEST, size - 0.5));
  const fits = size, least = Math.max(SMALLEST, size * WHOLE);
  while (wordBreaks(written) && size > least) resize(Math.max(least, size - 0.5));
  if (wordBreaks(written)) resize(fits); // a word this long is cut anyway, so it doesn't make the rest small
  written.classList.toggle('long', over()); // still more than fits: it scrolls, and shows that it does
  if (hint) { // the hint alone gets smaller instead
    field.placeholder = hint;
    field.style.removeProperty('--hint');
    let h = size;
    while (h > SMALLEST_HINT && over()) { h = Math.max(SMALLEST_HINT, h - 0.5); field.style.setProperty('--hint', `${h}px`); }
    if (hint !== words.writeHere && (cell.clientWidth < NARROW || over())) { // too small a cell to read it in: it opens under the cell instead
      field.dataset.hint = hint; field.placeholder = words.writeHere; field.style.removeProperty('--hint');
    }
  }
  if (middle) t.style.paddingTop = `${Math.max(2, Math.floor((cell.clientHeight - textHeight(t)) / 2))}px`;
}
