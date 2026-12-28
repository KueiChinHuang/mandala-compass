// <ask-dialog>: one question before something takes the place of what people wrote.
import { $, the } from '../dom.js';
import { Part } from './part.js';

export class AskDialog extends Part {
  private answer: ((yes: boolean) => void) | undefined;

  protected connected(signal: AbortSignal): void {
    const dialog = this.find<HTMLDialogElement>('dialog');
    const end = (yes: boolean) => { const { answer } = this; this.answer = undefined; dialog.close(); answer?.(yes); };
    the('ask-yes').addEventListener('click', () => end(true), { signal });
    the('ask-no').addEventListener('click', () => end(false), { signal });
    dialog.addEventListener('close', () => { if (!dialog.open) end(false); }, { signal }); // the Escape key
  }
  ask(head: string, text: string, yes: string): Promise<boolean> {
    the('ask-title').textContent = head; the('ask-text').textContent = text; the('ask-yes').textContent = yes;
    this.find<HTMLDialogElement>('dialog').showModal();
    $('ask-no')?.focus();
    return new Promise(done => { this.answer = done; });
  }
}
customElements.define('ask-dialog', AskDialog);

export const ask = (head: string, text: string, yes: string): Promise<boolean> => document.querySelector<AskDialog>('ask-dialog')!.ask(head, text, yes);
