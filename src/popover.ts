// Everything that opens beside a button: the Download and More menus, the colour themes, the move buttons.
// One is open at a time. It closes on Escape, or on a press or focus anywhere else. Arrow keys go through its buttons.
let now: { opener: HTMLElement; panel: HTMLElement; onClose: () => void } | null = null;

export const isOpen = (opener: HTMLElement): boolean => now?.opener === opener;

export function openPanel(opener: HTMLElement, panel: HTMLElement, onClose: () => void): void {
  closePanel();
  now = { opener, panel, onClose };
  opener.setAttribute('aria-expanded', 'true');
}
export function closePanel(back = false): void { // back: return the focus to the button
  if (!now) return;
  const { opener, onClose } = now;
  now = null;
  onClose();
  opener.setAttribute('aria-expanded', 'false');
  if (back) opener.focus({ preventScroll: true });
}

for (const t of ['pointerdown', 'focusin']) addEventListener(t, e => {
  const at = e.target instanceof Node ? e.target : null;
  if (now && !now.panel.contains(at) && !now.opener.contains(at)) closePanel();
});
addEventListener('keydown', e => {
  if (!now) return;
  if (e.key === 'Escape') { closePanel(true); return; }
  const step = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key];
  if (!step || !now.panel.contains(document.activeElement)) return;
  e.preventDefault();
  const all = [...now.panel.querySelectorAll<HTMLElement>('button:not(:disabled)')];
  all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]!.focus();
});
