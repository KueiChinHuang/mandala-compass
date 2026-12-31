// <download-menu>: the Download button, its list of file types, and making each file.
import { el } from '../dom.js';
import { fileName, markdown } from '../file.js';
import { words } from '../language.js';
import type { Paper, Result } from '../pdf.js';
import { store } from '../store.js';
import { DropMenu } from './drop-menu.js';
import { toast } from './toast-message.js';

type Chart = 'pdf' | 'pen' | 'png' | 'svg'; // pen: the PDF with room for handwriting

function save(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob), a = el('a', { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export class DownloadMenu extends DropMenu {
  private paper: Paper = /[-_](US|CA|MX|PH|CL|CO)\b/i.test(navigator.language) ? 'letter' : 'a4'; // the usual one for this person's region

  protected override connected(signal: AbortSignal): void {
    super.connected(signal);
    this.showPaper();
    this.find('.list').addEventListener('click', e => {
      const id = (e.target as Element).closest('button')?.id;
      if (id === 'letter' || id === 'a4') { this.paper = id; this.showPaper(); return; }
      const type = id?.split('-')[1];
      if (type === 'json') this.saveJSON();
      else if (type === 'md') this.saveMarkdown();
      else if (type) void this.saveChart(type as Chart);
    }, { signal });
  }
  private showPaper(): void {
    for (const b of this.find('#paper').children) b.setAttribute('aria-pressed', String(b.id === this.paper));
  }

  private saveJSON(): void {
    const { text } = store;
    save(fileName(store.doc.title, 'json'), new Blob([text], { type: 'application/json' }));
    store.markSaved(text);
    toast(words.savedJSON);
  }
  private saveMarkdown(): void {
    save(fileName(store.doc.title, 'md'), new Blob([markdown(store.doc)], { type: 'text/markdown' }));
    toast(words.savedMarkdown);
  }
  private async saveChart(type: Chart): Promise<void> {
    const button = this.find<HTMLButtonElement>('#export'), ext = type === 'pen' ? 'pdf' : type, T = ext.toUpperCase();
    button.disabled = true; button.textContent = words.making(T);
    try {
      const { blob, small } = await this.make(type);
      save(fileName(store.doc.title, ext, type === 'pen' ? words.penFile : ''), blob);
      toast(small.length ? words.readySmall(T, small.slice(0, 3), Math.max(0, small.length - 3)) : words.ready(T), small.length > 0);
    } catch (e) {
      console.error(e);
      toast(words.failed(T), true);
    }
    button.disabled = false; button.textContent = words.download;
  }
  private async make(type: Chart): Promise<Result> {
    const { makePDF, makePicture } = await import('../pdf.js'); // large, so only when it is needed
    const copy = { ...structuredClone(store.doc), lettering: store.lettering };
    if (type === 'png' || type === 'svg') return makePicture(copy, type);
    return makePDF(copy, type === 'pen' ? 'pen' : this.paper);
  }
}
customElements.define('download-menu', DownloadMenu);
