// Opening a sheet: a JSON file someone saved, or the example.
import { read, write, type Sheet } from './file.js';
import { language, words } from './language.js';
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
    if (file.size > LARGEST) throw new Error(words.tooBig);
    const next = read(await file.text());
    if (store.written && !await ask(words.openAsk, words.openAskText(store.changed), words.openYes)) return;
    open(next);
    toast(words.opened);
  } catch (e) { toast(words.notOpened((e as Error).message), true); }
}

// The example is a JSON file like any other, one for each language. To change it, download a new one here and put it in its place.
export async function openExample(quiet = false): Promise<void> { // quiet: it is already open, in another language
  try {
    const r = await fetch(new URL(language.example, import.meta.url));
    if (!r.ok) throw new Error(String(r.status));
    const next = read(await r.text()), had = store.written;
    if (had && !await ask(words.exampleAsk, words.exampleAskText(store.changed), words.exampleYes)) return;
    store.example = write(next);
    open(next);
    if (!quiet) toast(words.exampleOpened(had, !store.wide));
  } catch (e) { console.error(e); toast(words.exampleFailed); }
}
