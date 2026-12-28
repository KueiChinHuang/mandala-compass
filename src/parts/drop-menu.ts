// <drop-menu>: a button, and the list that opens under it. What each choice does is set by the page.
import { closePanel, isOpen, openPanel } from '../popover.js';
import { Part } from './part.js';

export class DropMenu extends Part {
  protected connected(signal: AbortSignal): void {
    const button = this.find('[aria-expanded]'), list = this.find('.list');
    button.addEventListener('click', () => {
      if (isOpen(button)) { closePanel(true); return; }
      list.hidden = false;
      openPanel(button, list, () => { list.hidden = true; });
      list.querySelector('button')?.focus();
    }, { signal });
    // Before the choice itself runs. A choice that only sets something, such as the paper size, leaves the list open.
    list.addEventListener('click', e => { if ((e.target as Element).closest('button:not([aria-pressed])')) closePanel(true); }, { capture: true, signal });
  }
}
customElements.define('drop-menu', DropMenu);
