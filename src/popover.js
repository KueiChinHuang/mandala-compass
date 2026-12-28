// Everything that opens beside a button: the Export and More menus, the colour themes, the move buttons.
// One is open at a time. It closes on Escape, or on a press or focus anywhere else. Arrow keys go through its buttons.
let now = null;

export const isOpen = opener => now?.opener === opener;

export function openPanel(opener, panel, onClose) {
  closePanel();
  now = { opener, panel, onClose };
  opener.setAttribute('aria-expanded', 'true');
}
export function closePanel(back) { // back: return the focus to the button
  if (!now) return;
  const { opener, onClose } = now;
  now = null;
  onClose();
  opener.setAttribute('aria-expanded', 'false');
  if (back) opener.focus({ preventScroll: true });
}

for (const t of ['pointerdown', 'focusin']) addEventListener(t, e => {
  if (now && !now.panel.contains(e.target) && !now.opener.contains(e.target)) closePanel();
});
addEventListener('keydown', e => {
  if (!now) return;
  if (e.key === 'Escape') { closePanel(true); return; }
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!step || !now.panel.contains(document.activeElement)) return;
  e.preventDefault();
  const all = [...now.panel.querySelectorAll('button:not(:disabled)')];
  all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus();
});
