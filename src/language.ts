// The languages of the page, and the one it is in now. To add one, add its words in words/, an example in site/, and one
// entry to LANGUAGES. A colour theme also has a name in each language, in themes.ts.
import { en, type Words } from './words/en.js';
import * as zhHant from './words/zh-Hant.js';

export type Code = 'en' | 'zh-Hant';
export interface Language {
  code: Code;
  suits: RegExp; // which of the languages set in a browser it is for
  words: Words;
  page?: Record<string, string>; // the words of index.html, which is in English itself
  example: string;
  film: string; // the short film at the bottom of the page, and with .jpg the picture before it plays
  letterings: boolean; // whether people can choose the lettering: the fonts have no Chinese characters
}
export const LANGUAGES: Language[] = [
  { code: 'en', suits: /^en\b/i, words: en, example: 'example.json', film: 'film/en', letterings: true },
  { code: 'zh-Hant', suits: /^zh-(Hant|TW|HK|MO)\b/i, words: zhHant.words, page: zhHant.page, example: 'example.zh-Hant.json', film: 'film/zh-Hant', letterings: false },
];

// The link decides, as in ?lang=zh-Hant. Without one, the first language of the browser that is here.
const asked = new URLSearchParams(location.search).get('lang');
export let language: Language = LANGUAGES.find(l => l.code === asked)
  ?? navigator.languages.map(own => LANGUAGES.find(l => l.suits.test(own))).find(l => l) ?? LANGUAGES[0]!;
export let words: Words = language.words;

// ---------- The words of index.html ----------
// An element names its words in data-words, its aria-label in data-label and its title in data-tip.
const ATTRIBUTES = [['label', 'aria-label'], ['tip', 'title']] as const;
// The English of each one, kept from the page itself before the first change
const all = [...document.querySelectorAll<HTMLElement>('[data-words], [data-label], [data-tip]')].map(n => ({ n, inside: [...n.childNodes], attributes: ATTRIBUTES.map(([, name]) => n.getAttribute(name)) }));

// Turns the two marks, **bold** and {only on a phone}, into elements. The rest stays plain text.
const marked = (text: string): Node[] => text.split(/(\*\*.+?\*\*|\{.+?\})/).map(part => {
  const bold = part.startsWith('**');
  if (!bold && !part.startsWith('{')) return new Text(part);
  const n = document.createElement(bold ? 'strong' : 'span');
  n.textContent = bold ? part.slice(2, -2) : part.slice(1, -1);
  if (!bold) n.className = 'phone';
  return n;
});

export function showWords(): void {
  const { code, page, film } = language, player = document.querySelector<HTMLVideoElement>('#film')!;
  document.documentElement.lang = code;
  player.poster = `${film}.jpg`;
  player.src = `${film}.mp4`; // this also stops a film that is playing in the other language
  for (const { n, inside, attributes } of all) {
    const { words: key } = n.dataset;
    if (key) n.replaceChildren(...(page ? marked(page[key]!) : inside));
    ATTRIBUTES.forEach(([data, name], i) => { const own = n.dataset[data]; if (own) n.setAttribute(name, page ? page[own]! : attributes[i]!); });
  }
}
export function setLanguage(next: Language): void {
  language = next;
  words = next.words;
  showWords();
}
