// <history-buttons>: Undo and Redo, with their keys. Clear stands beside them in index.html.
import { store } from '../store.js';
import { Part } from './part.js';

export class HistoryButtons extends Part {
  protected connected(signal: AbortSignal): void {
    const undo = this.find<HTMLButtonElement>('#undo'), redo = this.find<HTMLButtonElement>('#redo');
    const show = () => { undo.disabled = !store.canUndo; redo.disabled = !store.canRedo; };
    for (const event of ['draw', 'words', 'style'] as const) store.on(event, show, signal);
    show();
    undo.addEventListener('click', () => store.undo(), { signal });
    redo.addEventListener('click', () => store.redo(), { signal });
    addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      e.preventDefault();
      if (k === 'y' || e.shiftKey) store.redo(); else store.undo();
    }, { signal });
  }
}
customElements.define('history-buttons', HistoryButtons);
