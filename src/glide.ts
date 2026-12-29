// When two areas trade places, they glide past each other, so it is clear what moved.
// The trade itself is already done: only the picture catches up, so nobody has to wait for it.
import { store } from './store.js';

const TIME = 400; // milliseconds
const still = matchMedia('(prefers-reduced-motion: reduce)'); // some people feel unwell when things move

// Shows a box where the other one is, and lets it glide to its own place
function glide(box: HTMLElement, other: DOMRect, layer: number): void {
  const own = box.getBoundingClientRect();
  box.animate([
    { transform: `translate(${other.left - own.left}px, ${other.top - own.top}px)`, zIndex: layer },
    { transform: 'none', zIndex: layer },
  ], { duration: TIME, easing: 'ease-in-out' });
}

// After everything else that a move does, because the move buttons first look where the dots are
store.on('trade', ({ from, to }) => queueMicrotask(() => {
  if (still.matches) return;
  for (const kind of ['.block', '.cell', '.card']) { // on the chart, beside the centre, and in the list on a phone
    const [a, b] = [from, to].map(place => document.querySelector<HTMLElement>(`${kind}[data-kind="area"][data-at="${place}"]`));
    if (!a || !b) continue;
    const [left, arrived] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
    glide(b, left, 2); // the one that someone moved stays on top
    glide(a, arrived, 1);
  }
}));
