// When two areas or two prompts trade places, they glide past each other, so it is clear what moved.
// The trade itself is already done: only the picture catches up, so nobody has to wait for it.
import { store } from './store.js';

const TIME = 400; // milliseconds
const still = matchMedia('(prefers-reduced-motion: reduce)'); // some people feel unwell when things move

// Shows a box where the other one is, and lets it glide to its own place
function glide(box: Element, own: DOMRect, other: DOMRect, layer: number): void {
  box.animate([
    { transform: `translate(${other.left - own.left}px, ${other.top - own.top}px)`, zIndex: layer },
    { transform: 'none', zIndex: layer },
  ], { duration: TIME, easing: 'ease-in-out' });
}

// After everything else that a move does, because the move buttons first look where the dots are
store.on('trade', ({ kind, from, to }) => queueMicrotask(() => {
  if (still.matches) return;
  // An area is on the chart and beside the centre, a prompt is in every area. Each trades with the one next to it.
  const pairs = [...document.querySelectorAll(`[data-kind="${kind}"][data-at="${to}"]`)].flatMap(moved => {
    const other = moved.parentElement!.querySelector(`:scope > [data-kind="${kind}"][data-at="${from}"]`);
    return other ? [{ moved, other, here: moved.getBoundingClientRect(), there: other.getBoundingClientRect() }] : [];
  });
  for (const { moved, other, here, there } of pairs) {
    glide(moved, here, there, 2); // the one that someone moved stays on top
    glide(other, there, here, 1);
  }
}));
