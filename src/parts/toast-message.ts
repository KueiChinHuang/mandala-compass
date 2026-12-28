// <toast-message>: a short message at the bottom of the page.
import { the } from '../dom.js';
import { Part } from './part.js';

const SHOWN = 9000; // milliseconds

export class ToastMessage extends Part {
  private timer = 0;

  protected connected(signal: AbortSignal): void {
    this.find('button').addEventListener('click', () => { this.hidden = true; }, { signal });
  }
  show(text: string, stay: boolean): void {
    this.find('span').textContent = text;
    this.hidden = false;
    clearTimeout(this.timer);
    if (!stay) this.timer = window.setTimeout(() => { this.hidden = true; }, SHOWN);
  }
}
customElements.define('toast-message', ToastMessage);

// stay: until someone closes it
export const toast = (text: string, stay = false): void => the<ToastMessage>('toast').show(text, stay);
