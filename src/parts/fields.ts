// The spaces people write in.
import { el } from '../dom.js';
import { LONGEST } from '../file.js';
import { words } from '../language.js';
import { store } from '../store.js';
import { toast } from './toast-message.js';

export type Field = HTMLTextAreaElement;
export interface Watch { focus?: () => void; blur?: () => void; input?: () => void } // input: right after the words changed

interface Options {
  id: string;
  of?: string; // fields with the same words share this
  label: () => string; // what a screen reader calls it; it can hold words that change
  value: string;
  oneLine?: boolean;
  placeholder: string;
  set: (text: string) => void;
}

const labels = new WeakMap<Field, () => string>();
// After an area or a prompt gets other words
export function rename(): void { for (const t of document.querySelectorAll<Field>('textarea')) { const label = labels.get(t); if (label) t.setAttribute('aria-label', label()); } }

function field({ id, of = id, label, value, oneLine = false, placeholder, set }: Options, { focus, blur, input }: Watch): Field {
  const made = el('textarea', {
    id, value, placeholder, maxLength: LONGEST, rows: 1, dir: 'auto', 'aria-label': label(), autocomplete: 'off', data: { f: of },
    on: {
      input: ({ currentTarget: t }) => {
        if (oneLine && /[\r\n]/.test(t.value)) t.value = t.value.replace(/\s*[\r\n]+\s*/g, ' ');
        if (t.value.length >= LONGEST) toast(words.full, true);
        set(t.value);
        input?.();
        for (const twin of fieldsOf(of)) if (twin !== t) twin.value = t.value;
        store.typed(of);
      },
      keydown: e => { if (oneLine && e.key === 'Enter' && !e.isComposing) e.preventDefault(); },
      focus: () => focus?.(),
      blur: () => blur?.(),
    },
  });
  labels.set(made, label);
  return made;
}
// Every field on the page with these words
export const fieldsOf = (of: string): NodeListOf<Field> => document.querySelectorAll<Field>(`textarea[data-f="${of}"]`);

export const titleField = (watch: Watch = {}) => field({ id: 'title', label: () => words.titleLabel, value: store.doc.title, oneLine: true, placeholder: words.title, set: v => { store.doc.title = v; } }, watch);
export const centreField = (watch: Watch = {}) => field({ id: 'centre', label: () => words.centreLabel, value: store.doc.centre, oneLine: true, placeholder: words.centreHint, set: v => { store.doc.centre = v; } }, watch);
// The chart shows each name twice: in its area, and beside the centre (the twin)
export const nameField = (i: number, watch: Watch = {}, twin = '') => field({ id: `name-${i}${twin}`, of: `name-${i}`, label: () => words.nameLabel(i + 1, !!twin), value: store.area(i).name, oneLine: true, placeholder: words.nameArea, set: v => { store.area(i).name = v; } }, watch);
export const freeField = (i: number, watch: Watch = {}) => field({ id: `free-${i}`, label: () => words.openBoxLabel(store.title(i)), value: store.area(i).freeText, placeholder: words.writeAnything, set: v => { store.area(i).freeText = v; } }, watch);
export const itemField = (i: number, k: number, watch: Watch = {}) => field({ id: `item-${i}-${k}`, label: () => words.itemLabel(store.promptName(k), store.title(i)), value: store.area(i).items[k]!, placeholder: invite(k), set: v => { store.area(i).items[k] = v; } }, watch);
// On a phone a prompt stands in a list of its own, so it has no area
export const promptField = (i: number | null, k: number, watch: Watch = {}) => field({ id: `prompt-${i}-${k}`, of: `prompt-${k}`, label: () => words.promptLabel(k + 1), value: store.prompt(k), oneLine: true, placeholder: words.addPrompt, set: v => { store.doc.prompts[k] = v; } }, watch);

// What an empty cell says
export const invite = (k: number): string => (!store.prompt(k).trim() ? words.blankHint : store.wide ? words.writeHere : words.writeOrLeave);
