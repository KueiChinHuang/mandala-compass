// Small controls that more than one part of the page uses.
import { $, el, openBox, smallBoxes } from '../dom.js';
import { CREDIT } from '../settings.js';
import { store } from '../store.js';

export const credit = () => el('p', { className: 'credit', textContent: CREDIT });

// How an area looks: small boxes round its name, or one open box under it. What is written in the other one is kept.
export function shapeChoice(i: number): HTMLElement {
  const choice = (id: string, free: boolean, text: string, drawing: SVGElement) => el('label', {},
    el('input', { type: 'radio', name: 'shape', id, checked: store.area(i).free === free, on: { change: () => { store.setFree(i, free); $(id)?.focus(); } } }),
    drawing, el('span', { textContent: text }));
  return el('div', { className: 'shape', role: 'radiogroup', 'aria-label': `Boxes in ${store.title(i)}` },
    choice('shape-boxes', false, '8 small boxes', smallBoxes()), choice('shape-open', true, '1 open box', openBox()));
}

// With one area open: back to everything, and on to the next area
export function steps(open: number, heading: string, back: string): HTMLElement {
  const b = (id: string, text: string, to: number | null, off = false) => el('button', { type: 'button', id, textContent: text, disabled: off, on: { click: () => store.go(to) } });
  return el('div', { className: 'row steps' },
    b('back', back, null),
    el('h2', { id: 'edit-title', tabIndex: -1, textContent: heading }),
    el('span', {}, b('prev', 'Previous', open - 1, open === 0), ' ', b('next', 'Next', open + 1, open === 7)));
}
