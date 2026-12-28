// <download-menu>: the Download button, its list of file types, and making each file.
import { el } from '../dom.js';
import { fileName, markdown } from '../file.js';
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
    toast('Your JSON file is ready. Open it here whenever you’d like to come back.');
  }
  private saveMarkdown(): void {
    save(fileName(store.doc.title, 'md'), new Blob([markdown(store.doc)], { type: 'text/markdown' }));
    toast('Your Markdown file is ready. You can give it to an AI, or keep it as notes.');
  }
  private async saveChart(type: Chart): Promise<void> {
    const button = this.find<HTMLButtonElement>('#export'), ext = type === 'pen' ? 'pdf' : type, T = ext.toUpperCase();
    button.disabled = true; button.textContent = `Making your ${T}…`;
    try {
      const { blob, small } = await this.make(type);
      save(fileName(store.doc.title, ext, type === 'pen' ? ' with room to write' : ''), blob);
      const some = small.slice(0, 3).join(', ') + (small.length > 3 ? ` and ${small.length - 3} more` : '');
      toast(small.length ? `Your ${T} is ready, with everything in it. You wrote a lot in ${some}, so the text is smaller there.` : `Your ${T} is ready.`, small.length > 0);
    } catch (e) {
      console.error(e);
      toast(`The ${T} didn’t work this time. Your words are still here.${ext === 'pdf' ? ' You can also use your browser’s Print and choose “Save as PDF”.' : ' Please try again.'}`, true);
    }
    button.disabled = false; button.textContent = 'Download';
  }
  private async make(type: Chart): Promise<Result> {
    const { makePDF, makePicture } = await import('../pdf.js'); // large, so only when it is needed
    const copy = structuredClone(store.doc);
    if (type === 'png' || type === 'svg') return makePicture(copy, type);
    return makePDF(copy, type === 'pen' ? 'pen' : this.paper);
  }
}
customElements.define('download-menu', DownloadMenu);
