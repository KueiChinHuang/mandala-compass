// The JSON file: what it looks like, and careful reading of one.
import { DEFAULT_TITLE, WORD, START_CENTRE, START_PROMPTS } from './settings.js';
import { DEFAULT_LETTERING, letteringOf } from './letterings.js';
import { DEFAULT_THEME, themeOf } from './themes.js';

// Everything someone can fill in on the sheet, and how it looks.
export interface Area {
  name: string;
  free: boolean; // one open space instead of 8 cells
  freeText: string;
  items: string[]; // one for each prompt
}
export interface Sheet {
  theme: string;
  lettering: string;
  large: boolean; // larger words, in taller boxes on the page
  title: string;
  centre: string;
  prompts: string[]; // 8, the same in every area
  areas: Area[]; // 8, in reading order
}

// APP marks the JSON files. It is not the name people see: keep it, or files made earlier no longer open.
const APP = 'mandala-worksheet', VERSION = 6;
export const LONGEST = 20000; // characters in one space; the page stops there too, so a file made here always opens again

export const blank = (): Sheet => ({
  theme: DEFAULT_THEME,
  lettering: DEFAULT_LETTERING,
  large: false,
  title: '',
  centre: START_CENTRE,
  prompts: [...START_PROMPTS],
  areas: Array.from({ length: 8 }, () => ({ name: '', free: false, freeText: '', items: Array<string>(8).fill('') })),
});
// The sheet with some of its words taken away. The colours and the lettering always stay.
//   actions  what is written in the cells and open boxes; prompts  the shared titles; everything  all words
const actionsCleared = (areas: Area[]): Area[] => areas.map(a => ({ ...a, freeText: '', items: Array(8).fill('') }));
export type Clearing = 'actions' | 'prompts' | 'everything';
export const CLEAR: Record<Clearing, (doc: Sheet) => Sheet> = {
  actions: doc => ({ ...doc, areas: actionsCleared(doc.areas) }),
  prompts: doc => ({ ...doc, prompts: Array(8).fill('') }),
  everything: doc => ({ ...blank(), theme: doc.theme, lettering: doc.lettering, large: doc.large, centre: '', prompts: Array(8).fill('') }),
};
// Whether there is anything of the person's own in it. The starting prompts and the style are not.
export const hasWords = (doc: Sheet): boolean => !!(doc.title.trim() || (doc.centre !== START_CENTRE && doc.centre.trim())
  || doc.prompts.some((t, i) => t.trim() && t !== START_PROMPTS[i])
  || doc.areas.some(a => a.name.trim() || a.freeText.trim() || a.items.some(t => t.trim())));
export const write = (doc: Sheet): string => JSON.stringify({ app: APP, version: VERSION, theme: doc.theme, lettering: doc.lettering, ...(doc.large && { large: true }), title: doc.title, centre: doc.centre, prompts: doc.prompts, areas: doc.areas }, null, 2);

// The name of a downloaded file: the title and the person's own date and time, like "My Mandala 2026-12-28 17.49.pdf".
// Any title works. What some computers refuse in a name becomes a space, and a very long title is cut between letters.
const TITLE_LETTERS = 80, TITLE_BYTES = 160; // most systems stop at 255 bytes for the whole name
export function fileName(title: string, ext: string, more = '', now = new Date()): string {
  const clean = title.normalize('NFC')
    .replace(/\p{Surrogate}/gu, '')
    .replace(/[\p{Cc}\u061C\u200B\u200E\u200F\u2028-\u202E\u2060-\u206F\uFEFF<>:"/\\|?*]/gu, ' ') // the joiners inside emoji stay
    .replace(/\s+/g, ' ').replace(/^[ .~]+/, '').trim();
  const letters = Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(clean), s => s.segment) : Array.from(clean);
  const size = new TextEncoder();
  let name = '', bytes = 0;
  for (const c of letters.slice(0, TITLE_LETTERS)) {
    bytes += size.encode(c).length;
    if (bytes > TITLE_BYTES) break;
    name += c;
  }
  const two = (n: number) => String(n).padStart(2, '0');
  const when = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}.${two(now.getMinutes())}`; // no colon: Windows refuses it
  return `${name.trim() || DEFAULT_TITLE} ${when}${more}.${ext}`;
}

// The whole chart as Markdown that makes sense on its own, for giving to an AI or keeping as notes.
export function markdown(doc: Sheet): string {
  // Links and pictures stay plain words, so nothing loads from elsewhere when the notes are read. Invisible "tag" letters, which
  // can hide a message to an AI, are left out, except in the flags of England, Scotland and Wales, which are made of them.
  const safe = (t: string) => t.replace(/(\u{1F3F4}[\u{E0030}-\u{E0039}\u{E0061}-\u{E007A}]{3,6}\u{E007F})|[\u{E0000}-\u{E007F}]/gu, '$1')
    .replace(/\r\n?/g, '\n').replace(/[\\*`<[\]]/g, '\\$&').replace(/^(\s*)#/gm, '$1\\#').trim();
  const line = (t: string) => safe(t).replace(/\s*\n\s*/g, ' ');
  const out = [`# ${line(doc.title) || DEFAULT_TITLE}`,
    `This is a mandala compass: one word or idea in the centre, 8 areas around it, and the same 8 ${WORD.many} in every area with my own actions under them. Anything left open is open on purpose.`,
    `**In the centre:** ${line(doc.centre) || 'left open'}`];
  doc.areas.forEach((a, i) => {
    out.push(`## Area ${i + 1}: ${line(a.name) || 'no name yet'}`);
    if (a.free) { out.push(safe(a.freeText) || 'Left open.'); return; }
    const list: string[] = [], open: string[] = [];
    a.items.forEach((t, k) => {
      const head = line(doc.prompts[k]!), text = safe(t).replace(/\n/g, '\n  ');
      if (text) list.push(head ? `- **${head}${/[?!:.…？！：。]$/.test(head) ? '' : ':'}** ${text}` : `- ${text}`);
      else if (head) open.push(`- ${head}`);
    });
    if (list.length) out.push(list.join('\n'));
    if (open.length) out.push(`Left open:\n\n${open.join('\n')}`);
    else if (!list.length) out.push('Left open.');
  });
  return out.join('\n\n') + '\n';
}

// Returns a clean document, or throws an Error whose message is meant for the person.
export function read(text: string): Sheet {
  let d; // anything at all, until it is checked below
  try { d = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('This file won’t open here. It may not be a JSON file, or part of it may be missing.'); }
  if (!d || typeof d !== 'object' || d.app !== APP) throw new Error('This file seems to come from somewhere else. Please choose a JSON file you downloaded here.');
  if (Number.isInteger(d.version) && d.version > VERSION) throw new Error('This file comes from a newer version of this page. To open it, reload the page and try again. Reloading clears what’s here, so download it first if you want to keep it.');
  const str = (v: unknown): v is string => typeof v === 'string' && v.length <= LONGEST;
  const eight = (v: unknown): v is string[] => Array.isArray(v) && v.length === 8 && v.every(str);
  if (d.version < 6) d.lettering = DEFAULT_LETTERING; // letterings came with version 6
  if (d.version < 5) d.theme = DEFAULT_THEME; // colour themes came with version 5
  if (d.version < 3) d.title = ''; // the title came with version 3
  if (d.version === 1) d.prompts = Array(8).fill(''); // version 1 had no shared titles
  // versions 1 to 3 also kept a colour for each area; it is left out, because colours belong to places
  const good = Number.isInteger(d.version) && d.version >= 1 && str(d.theme) && str(d.lettering) && str(d.title) && eight(d.prompts) && str(d.centre) && Array.isArray(d.areas) && d.areas.length === 8 && d.areas.every((a: Partial<Area> | null) =>
    a && str(a.name) && typeof a.free === 'boolean' && str(a.freeText) && eight(a.items));
  if (!good) throw new Error('Part of this file seems to be missing, so it won’t open here. If you have an earlier copy, please try that one.');
  return { theme: themeOf(d.theme).id, lettering: letteringOf(d.lettering).id, large: d.large === true, title: d.title, centre: d.centre, prompts: [...d.prompts], areas: d.areas.map((a: Area) => ({ name: a.name, free: a.free, freeText: a.freeText, items: [...a.items] })) };
}
