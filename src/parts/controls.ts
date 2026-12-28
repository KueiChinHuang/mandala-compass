// Small controls that more than one part of the page uses.
import { $, el } from '../dom.js';
import { CREDIT } from '../settings.js';
import { store } from '../store.js';

export const credit = () => el('p', { className: 'credit', textContent: CREDIT });

export const freeSwitch = (i: number) => el('label', { className: 'switch' },
  el('input', { type: 'checkbox', role: 'switch', id: 'free-switch', checked: store.area(i).free, on: { change: e => { store.setFree(i, e.currentTarget.checked); $('free-switch')?.focus(); } } }),
  'Free space');

// With one area open: back to everything, and on to the next area
export function steps(open: number, heading: string, back: string): HTMLElement {
  const b = (id: string, text: string, to: number | null, off = false) => el('button', { type: 'button', id, textContent: text, disabled: off, on: { click: () => store.go(to) } });
  return el('div', { className: 'row steps' },
    b('back', back, null),
    el('h2', { id: 'edit-title', tabIndex: -1, textContent: heading }),
    el('span', {}, b('prev', 'Previous', open - 1, open === 0), ' ', b('next', 'Next', open + 1, open === 7)));
}
