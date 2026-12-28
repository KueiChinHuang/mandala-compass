// A part of the page as a web component. Its words and buttons are in index.html, or it builds them itself.
// It has no shadow root, so style.css, the labels and the browser's own search and print work as on any page.
export abstract class Part extends HTMLElement {
  private life: AbortController | undefined;
  // Runs each time it is put on the page. Whatever listens with this signal stops when it is taken off again.
  protected abstract connected(signal: AbortSignal): void;

  connectedCallback(): void {
    this.life = new AbortController();
    this.connected(this.life.signal);
  }
  disconnectedCallback(): void { this.life?.abort(); }

  // Something inside this part that is always there
  protected find<T extends Element = HTMLElement>(selector: string): T {
    const n = this.querySelector<T>(selector);
    if (!n) throw new Error(`<${this.localName}> has no ${selector}`);
    return n;
  }
}
