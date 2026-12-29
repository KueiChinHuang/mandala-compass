// Small helpers for building the page. Words are always set as text, never read as HTML, so nothing people type can run.

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;
// For the parts that are always in index.html
export const the = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const n = $<T>(id);
  if (!n) throw new Error(`index.html has no #${id}`);
  return n;
};

type Listeners<T> = { [E in keyof HTMLElementEventMap]?: (e: HTMLElementEventMap[E] & { currentTarget: T }) => void };
type Props<T> = Partial<Omit<T, 'style' | 'dataset'>> & {
  on?: Listeners<T>;
  data?: Record<string, string | number>;
  [aria: `aria-${string}`]: string;
};
type Kid = Node | string | null | undefined;

// A new element: its properties or attributes, what it listens to, and what is in it
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props<HTMLElementTagNameMap[K]> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') for (const [e, f] of Object.entries(v as Record<string, EventListener>)) n.addEventListener(e, f);
    else if (k === 'data') for (const [name, value] of Object.entries(v as Record<string, string | number>)) n.dataset[name] = String(value);
    else if (k in n) Object.assign(n, { [k]: v });
    else n.setAttribute(k, String(v));
  }
  n.append(...kids.filter(x => x != null));
  return n;
}

// The small drawings on buttons that the scripts make
const SVG = 'http://www.w3.org/2000/svg';
const shape = (tag: string, attributes: Record<string, string>) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attributes)) n.setAttribute(k, v);
  return n;
};
const drawing = (...shapes: SVGElement[]) => {
  const n = shape('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' });
  n.append(...shapes);
  return n;
};
export const dots = () => drawing(...['3', '8', '13'].flatMap(cy => ['5', '11'].map(cx => shape('circle', { cx, cy, r: '1.5' }))));
const boxes = (...all: [x: number, y: number, width: number, height: number][]) => drawing(...all.map(([x, y, width, height]) => shape('rect', { x: `${x}`, y: `${y}`, width: `${width}`, height: `${height}`, rx: '1' })));
export const smallBoxes = () => boxes(...[1, 6, 11].flatMap(y => [1, 6, 11].map((x): [number, number, number, number] => [x, y, 4, 4])));
export const openBox = () => boxes([1, 1, 14, 4], [1, 6, 14, 9]);
export const grow = () => drawing(shape('path', { d: 'M9 2h5v5h-1.7V4.9L9.6 7.6 8.4 6.4l2.7-2.7H9zM7 14H2V9h1.7v2.1l2.7-2.7 1.2 1.2-2.7 2.7H7z' }));

// A tinted part of the page points at the colours of its place, 0 to 7 or the centre; look.ts says what those are.
export const TONES = ['strong', 'light', 'text', 'name', 'action', 'prompt', 'edge', 'mark'] as const;
export function tint<T extends HTMLElement>(n: T, place: number | 'centre'): T {
  for (const k of TONES) n.style.setProperty(`--${k}`, `var(--${place}-${k})`);
  return n;
}

// Tells people who use a screen reader what just changed
export function say(text: string): void {
  const live = the('live');
  live.textContent = '';
  setTimeout(() => { live.textContent = text; }, 30);
}
