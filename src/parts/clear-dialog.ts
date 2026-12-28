// <clear-dialog>: lets people choose what to clear. An untouched example gives the first page back without asking.
import { blank, CLEAR, write, type Clearing } from '../file.js';
import { WORD } from '../settings.js';
import { store } from '../store.js';
import { Part } from './part.js';
import { toast } from './toast-message.js';

const CLEARED: Record<Clearing, string> = { actions: 'The actions are cleared.', prompts: `The ${WORD.many} are cleared.`, everything: 'Everything is open now.' };
const isClearing = (what: string): what is Clearing => what in CLEAR;

export class ClearDialog extends Part {
  protected connected(signal: AbortSignal): void {
    this.addEventListener('click', e => {
      const what = (e.target as Element).closest('button')?.id.slice('clear-'.length);
      if (!what) return;
      this.dialog.close();
      if (isClearing(what)) this.clear(what);
    }, { signal });
  }
  private get dialog(): HTMLDialogElement { return this.find('dialog'); }

  open(): void {
    if (store.text === store.example) {
      const next = blank();
      store.markSaved(write(next));
      store.replace(next);
      toast('A fresh page, ready for your own words.');
      return;
    }
    this.dialog.showModal();
    this.find('#clear-stay').focus({ preventScroll: true });
    this.dialog.scrollTop = 0;
  }
  private clear(what: Clearing): void {
    const next = CLEAR[what](store.doc);
    if (write(next) === store.text) { toast('There was nothing to clear there. Your page is just as it was.'); return; }
    store.replace(next, what === 'everything');
    toast(`${CLEARED[what]} Undo brings your words back.`);
  }
}
customElements.define('clear-dialog', ClearDialog);
