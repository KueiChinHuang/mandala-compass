// The sheet that is open, what is selected, and the steps that Undo brings back. It lives only in this open page.
// The parts of the page change the sheet through here, and listen here to know when to draw themselves again.
import { $, say } from './dom.js';
import { blank, hasWords, read, translated, write, type Sheet } from './file.js';
import { language, words } from './language.js';
import { DEFAULT_LETTERING } from './letterings.js';

export type Tab = 'areas' | 'prompts';
export interface Selection { area: number | null; item: number | null }

interface Events {
  draw: undefined; // places changed or another sheet is open: draw everything again
  trade: { kind: 'area' | 'prompt'; from: number; to: number }; // two of them traded places, and are drawn there
  words: string; // someone wrote in this field
  style: undefined; // other colours or lettering
  select: undefined; // another area or cell is selected
  saved: undefined; // the sheet is now in a JSON file
  fit: undefined; // the letters have another width, so the words need to fit again
  go: number | null; // one area was opened or closed; this is the one that was open before
}

const STEPS = 200; // how many Undo remembers
const PAUSE = 1200; // milliseconds; typing in one field without a longer pause is one step

class Store {
  doc: Sheet = blank();
  sel: Selection = { area: null, item: null }; // what the controls act on
  open: number | null = null; // the one area shown on its own, or null for the whole chart
  tab: Tab = 'areas'; // on a phone
  wide = true; // the full chart, or the phone layout
  example: string | null = null; // the example as it was opened; until it is changed, there is nothing of the person's own in it

  private readonly events = new EventTarget();
  private exported = new Set([write(this.doc)]); // every state that is also in a JSON file, and the blank page
  private past: string[] = [];
  private future: string[] = [];
  private current = write(this.doc);
  private lastField: string | null = null;
  private lastTime = 0;

  on<K extends keyof Events>(event: K, run: (detail: Events[K]) => void, signal?: AbortSignal): void {
    this.events.addEventListener(event, e => run((e as CustomEvent<Events[K]>).detail), signal ? { signal } : {});
  }
  private tell<K extends keyof Events>(event: K, detail: Events[K]): void {
    this.events.dispatchEvent(new CustomEvent(event, { detail }));
  }
  draw(): void { this.tell('draw', undefined); }
  fit(): void { this.tell('fit', undefined); }

  // ---------- About the sheet ----------
  title(i: number): string { return this.area(i).name.trim() || words.area(i + 1); }
  promptName(k: number): string { return this.prompt(k).trim() || words.prompt(k + 1); }
  area(i: number) { return this.doc.areas[i]!; }
  prompt(k: number): string { return this.doc.prompts[k]!; }
  // How it looks in this language. The sheet keeps the lettering someone chose, for when they come back to it.
  get lettering(): string { return language.letterings ? this.doc.lettering : DEFAULT_LETTERING; }
  get text(): string { return write(this.doc); }
  // There are words here that no JSON file has
  get changed(): boolean { return hasWords(this.doc) && !this.exported.has(this.text); }
  // There are words here that are the person's own
  get written(): boolean { return hasWords(this.doc) && this.text !== this.example; }
  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }

  // ---------- Undo ----------
  // Called after every change
  private log(field: string | null = null): void {
    const now = this.text;
    if (now === this.current) return;
    if (!field || field !== this.lastField || Date.now() - this.lastTime > PAUSE) this.past.push(this.current);
    if (this.past.length > STEPS) this.past.shift();
    this.future.length = 0;
    this.current = now; this.lastField = field; this.lastTime = Date.now();
  }
  private travel(from: string[], to: string[], word: string): void {
    const next = from.pop();
    if (next === undefined) return;
    to.push(this.current);
    this.current = next; this.lastField = null;
    this.doc = read(next);
    const id = document.activeElement?.id;
    this.sel = { area: null, item: null };
    this.draw();
    if (id) $(id)?.focus({ preventScroll: true });
    say(word);
  }
  undo(): void { this.travel(this.past, this.future, words.undone); }
  redo(): void { this.travel(this.future, this.past, words.redone); }

  // ---------- Changes ----------
  typed(field: string): void {
    this.log(field);
    this.tell('words', field);
  }
  setStyle(part: 'theme' | 'lettering', id: string, spoken: string): void {
    if (this.doc[part] === id) return;
    this.doc[part] = id;
    this.log(part);
    this.tell('style', undefined);
    say(spoken);
  }
  // The two trade places, so the rest of the chart stays where it is.
  swapAreas(a: number, b: number): void {
    if (a === b || b < 0 || b > 7) return;
    swap(this.doc.areas, a, b);
    this.sel = { area: b, item: null };
    if (this.open !== null) this.open = this.open === a ? b : this.open === b ? a : this.open;
    this.log();
    this.draw();
    this.tell('trade', { kind: 'area', from: a, to: b });
    say(words.areaMoved(this.title(b), b + 1));
  }
  // A small title is shared, so it moves in every area and takes what is written under it along.
  swapPrompts(area: number | null, a: number, b: number): void {
    if (a === b || b < 0 || b > 7) return;
    for (const list of [this.doc.prompts, ...this.doc.areas.map(r => r.items)]) swap(list, a, b);
    this.sel = { area, item: b };
    this.log();
    this.draw();
    this.tell('trade', { kind: 'prompt', from: a, to: b });
    say(words.promptMoved(this.promptName(b), b + 1));
  }
  // Moves a small title if there is one, otherwise the area
  swap(area: number | null, item: number | null, to: number): void {
    if (item !== null) this.swapPrompts(area, item, to);
    else if (area !== null) this.swapAreas(area, to);
  }
  // Some places on, or back
  move(area: number | null, item: number | null, by: number): void { this.swap(area, item, (item ?? area ?? 0) + by); }
  setFree(i: number, on: boolean): void {
    this.area(i).free = on;
    this.log();
    this.sel = { area: i, item: null };
    this.draw();
    say(on ? words.nowOpenBox : words.nowSmallBoxes);
  }
  // Another sheet, as one step that Undo brings back
  replace(next: Sheet, back = true): void { // back: to the whole chart
    this.doc = next;
    this.log();
    if (back) { this.sel = { area: null, item: null }; this.open = null; }
    this.draw();
  }

  // After a change of language. It is not a step of its own, so the steps before it change along.
  translate(): void {
    const change = (text: string) => write(translated(read(text)));
    this.past = this.past.map(change);
    this.future = this.future.map(change);
    this.exported = new Set([...this.exported].map(change));
    this.example &&= change(this.example);
    this.doc = translated(this.doc);
    this.current = this.text; this.lastField = null;
    this.draw();
  }

  // ---------- Around the sheet ----------
  select(area: number | null, item: number | null): void {
    if (this.sel.area === area && this.sel.item === item) return;
    this.sel = { area, item };
    this.tell('select', undefined);
  }
  go(i: number | null, tab = this.tab): void {
    const from = this.open;
    this.open = i; this.tab = tab;
    this.sel = { area: i ?? from, item: null };
    this.draw();
    this.tell('go', from);
  }
  // This sheet is in a JSON file, or came from one
  markSaved(text = this.text): void {
    this.exported.add(text);
    this.tell('saved', undefined);
  }
}

function swap<T>(list: T[], a: number, b: number): void { [list[a], list[b]] = [list[b]!, list[a]!]; }

export const store = new Store();
