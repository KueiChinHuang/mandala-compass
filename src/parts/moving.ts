// The dots that move an area, or a small title: by dragging, with the arrow keys, or with the buttons they open.
import { $, dots, el, tint } from '../dom.js';
import { closePanel, isOpen, openPanel } from '../popover.js';
import { store } from '../store.js';

// What moves: an area, or a small title (item), which moves in every area. On a phone a title has no area.
interface Moving { area: number | null; item: number | null; twin: string }

const nameOf = ({ area, item }: Moving): string => (item !== null ? store.promptName(item) : store.title(area ?? 0));
const placeOf = ({ area, item }: Moving): number => item ?? area ?? 0;
const movedBy = (m: Moving, by: number): Moving => (m.item === null ? { ...m, area: placeOf(m) + by } : { ...m, item: m.item + by });
const gripId = ({ area, item, twin }: Moving): string => `grip-${area}-${item ?? 'name'}${twin}`;
const move = (m: Moving, by: number): void => store.move(m.area, m.item, by);

let dragged = false; // the click that ends a drag doesn't open the buttons

export function grip(area: number | null, item: number | null, twin = ''): HTMLButtonElement {
  const m: Moving = { area, item, twin };
  const what = item === null ? nameOf(m) : `${nameOf(m)} in every area`;
  return el('button', {
    type: 'button', className: 'grip', id: gripId(m), title: item === null ? 'Drag to move, or click to choose' : 'Drag to move in every area, or click to choose',
    'aria-label': `Move ${what}. Drag, use the arrow keys, or select it to choose.`,
    on: {
      keydown: e => {
        const by = ({ ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 } as Record<string, number>)[e.key];
        if (!by) return;
        e.preventDefault();
        move(m, by);
        $(gripId(movedBy(m, by)))?.focus();
      },
      pointerdown: e => drag(e, e.currentTarget, m),
      touchmove: e => { if (dragged) e.preventDefault(); }, // or a quick drag counts as a scroll, and the next tap only stops it
      click: ({ currentTarget: b }) => {
        if (!store.wide || dragged) return;
        if (isOpen(b)) closePanel(true); else openMoves(b, m);
      },
    },
  }, dots());
}

// Move buttons beside the dots, for a tap or a key press instead of a drag
function openMoves(b: HTMLElement, m: Moving, want = 0): void { // want: the button to go on with after a move
  store.select(m.area, m.item);
  const at = placeOf(m);
  // A move is a trade with the place before or after, so each button names what is there
  const button = (by: number) => {
    const other = movedBy(m, by);
    if (at + by < 0 || at + by > 7) return null;
    const arrow = el('span', { 'aria-hidden': 'true', textContent: by < 0 ? '←' : '→' }), name = el('span', { textContent: nameOf(other) });
    return el('button', { type: 'button', id: `pop-${by}`, 'aria-label': `Trade places with ${nameOf(other)}`, on: { click: () => {
      move(m, by);
      const dots = $(gripId(other));
      if (dots) openMoves(dots, other, by);
    } } }, ...(by < 0 ? [arrow, name] : [name, arrow]));
  };
  const box = el('div', { className: 'pop moving', role: 'group', 'aria-label': `Move ${nameOf(m)}` },
    el('span', { textContent: m.item === null ? 'Trade places with' : 'Trade places in every area with' }), button(-1), button(1));
  const sheet = b.closest<HTMLElement>('.sheet')!;
  sheet.append(box);
  const g = b.getBoundingClientRect(), s = sheet.getBoundingClientRect();
  const below = g.bottom + box.offsetHeight + 12 < innerHeight;
  box.style.left = `${Math.min(Math.max(g.right - s.left - box.offsetWidth, 6), s.width - box.offsetWidth - 6)}px`;
  box.style.top = `${below ? g.bottom - s.top + 4 : g.top - s.top - box.offsetHeight - 4}px`;
  openPanel(b, box, () => box.remove());
  const all = [...box.querySelectorAll<HTMLElement>('button')];
  (all.find(x => x.id === `pop-${want}`) ?? all[0])?.focus({ preventScroll: true });
}

const NUDGE = 5; // pixels before a press becomes a drag
const EDGE = 60; // pixels from the top or bottom of the window where it scrolls along

function drag(e: PointerEvent, handle: HTMLElement, m: Moving): void {
  dragged = false;
  if (e.button) return;
  e.preventDefault();
  const kind = m.item === null ? 'area' : 'prompt';
  const from = handle.closest<HTMLElement>(`[data-kind="${kind}"]`);
  const watching = new AbortController(), { signal } = watching;
  let chip: HTMLElement | undefined, over: HTMLElement | null = null, scroll = 0, last = e, frame = 0;
  // A small title lights up in every area
  const paint = (n: HTMLElement | null, name: string, on: boolean) => {
    if (n) for (const x of m.item === null ? [n] : document.querySelectorAll(`[data-kind="prompt"][data-at="${n.dataset.at}"]`)) x.classList.toggle(name, on);
  };
  const look = () => {
    const t = document.elementFromPoint(last.clientX, last.clientY)?.closest<HTMLElement>(`[data-kind="${kind}"]`) ?? null;
    const next = t !== from && Number(t?.dataset.at) !== placeOf(m) ? t : null;
    if (next !== over) { paint(over, 'drop', false); paint(next, 'drop', true); over = next; }
  };
  const tick = () => { if (scroll) { scrollBy(0, scroll); look(); } frame = requestAnimationFrame(tick); };
  const start = () => {
    dragged = true; closePanel();
    chip = tint(el('div', { className: 'chip', textContent: nameOf(m) }), m.area ?? 0);
    document.body.append(chip);
    paint(from, 'lifted', true);
    frame = requestAnimationFrame(tick);
    return chip;
  };
  const end = (drop: boolean) => {
    cancelAnimationFrame(frame);
    watching.abort();
    chip?.remove(); paint(from, 'lifted', false); paint(over, 'drop', false);
    if (drop && over) store.swap(m.area, m.item, Number(over.dataset.at));
    else if (!chip) handle.focus();
  };
  addEventListener('pointermove', p => {
    if (p.pointerId !== e.pointerId) return;
    last = p;
    if (!chip && Math.hypot(p.clientX - e.clientX, p.clientY - e.clientY) < NUDGE) return;
    chip ??= start();
    chip.style.left = `${p.clientX}px`; chip.style.top = `${p.clientY}px`;
    scroll = p.clientY < EDGE ? -8 : p.clientY > innerHeight - EDGE ? 8 : 0;
    look();
  }, { signal });
  addEventListener('pointerup', p => { if (p.pointerId === e.pointerId) end(true); }, { signal });
  addEventListener('pointercancel', () => end(false), { signal });
  addEventListener('keydown', k => { if (k.key === 'Escape') end(false); }, { signal });
}
