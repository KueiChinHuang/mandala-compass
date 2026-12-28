// Opening a sheet: a JSON file someone saved, or the example.
import { read, write, type Sheet } from './file.js';
import { ask } from './parts/ask-dialog.js';
import { toast } from './parts/toast-message.js';
import { store } from './store.js';

const LARGEST = 5e6; // bytes

// Takes the place of the whole sheet, as one step that Undo brings back
function open(next: Sheet): void {
  store.markSaved(write(next));
  store.replace(next);
}

export async function openFile(file: File): Promise<void> {
  try {
    if (file.size > LARGEST) throw new Error('This file is too big to open here. Please choose a JSON file you downloaded here.');
    const next = read(await file.text());
    if (store.written && !await ask('Open this file here?', store.changed ? 'It takes the place of what you’ve written, and some of that isn’t in a JSON file yet. You can keep this page and download one first. Undo can also bring your words back while this page stays open.' : 'It takes the place of what’s here now. Undo can bring that back while this page stays open.', 'Open the file')) return;
    open(next);
    toast('Welcome back. Everything from your file is here.');
  } catch (e) { toast(`${(e as Error).message} Your page is just as it was.`, true); }
}

// The example is a JSON file like any other, example.json. To change it, download a new one here and put it in its place.
export async function openExample(): Promise<void> {
  try {
    const r = await fetch(new URL('example.json', import.meta.url));
    if (!r.ok) throw new Error(String(r.status));
    const next = read(await r.text()), had = store.written;
    if (had && !await ask('See the example here?', `It takes the place of what you’ve written${store.changed ? ', and some of that isn’t in a JSON file yet' : ''}. Undo brings your words back while this page stays open.`, 'See the example')) return;
    store.example = write(next);
    open(next);
    toast(`Here’s one way it can look. ${had ? 'Undo brings your words back.' : `When you’re ready for your own, use the Clear button${store.wide ? '' : ' in the ⋯ menu'}.`}`);
  } catch (e) { console.error(e); toast('The example didn’t open this time. Your page is just as it was.'); }
}
