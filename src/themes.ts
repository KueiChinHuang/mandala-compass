// The colour themes. To add one, add one entry to THEMES: the page, PDF, PNG, SVG and JSON all read it from here.
//
// A theme colours places on the chart, never the words, so moving an area doesn't move a colour.
//   areas   one for each of the 8 places, in reading order:
//             strong  the area's name        light  the cells you write in
//             text    on both of them        edge   an outline round each cell (optional)
//             mark    highlights and buttons on the page, never printed (optional, else the same as strong)
//   centre  light (fill), strong (outline) and text, which the title uses too
// Three more tones are worked out from these, in every theme: name, a darker shade of text for the area names, action, a
// much darker one for what people write, and prompt, a softer one for the small titles above it. The names are also bold
// and larger, so the eye finds them first, then the actions.
// Keep text at a contrast of 4.5 or more on the strong colour; tests/themes.ts checks it.

import type { Code } from './language.js';

interface Colours { strong: string; light: string; text: string; edge?: string; mark?: string }
export interface Tones extends Colours { name: string; action: string; prompt: string }
interface Palette<C> {
  id: string;
  name: Record<Code, string>;
  row: 'manyColours' | 'oneColour'; // the heading it stands under in the Style menu
  centre: C;
  areas: C[];
}
export type Theme = Palette<Tones>;

const areas = (rows: [strong: string, light: string, text: string][]): Colours[] => rows.map(([strong, light, text]) => ({ strong, light, text }));
// One colour at three depths: centre, areas, cells
const oneColour = (id: string, name: Record<Code, string>, centre: string, strong: string, light: string, text: string): Palette<Colours> => ({
  id, name, row: 'oneColour',
  centre: { light: centre, strong: centre, text },
  areas: Array(8).fill({ strong, light, text }),
});

const channels = (c: string): number[] => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const blend = (a: string, b: string, part: number): string => { const y = channels(b); return `#${channels(a).map((v, i) => Math.round(v + (y[i]! - v) * part).toString(16).padStart(2, '0')).join('').toUpperCase()}`; };
const brightness = (c: string): number => channels(c).map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
const contrast = (a: string, b: string): number => { const x = brightness(a), y = brightness(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Moves a colour towards another in small steps, for as long as the contrast on the cell allows
function towards(from: string, to: string, cell: string, allowed: (contrast: number) => boolean, most: number): string {
  let best = from;
  for (let part = 0.02; part <= most + 1e-9; part += 0.02) {
    const next = blend(from, to, part);
    if (!allowed(contrast(next, cell))) break;
    best = next;
  }
  return best;
}
const withTones = (c: Colours): Tones => ({
  ...c,
  name: towards(c.text, '#000000', c.strong, x => x <= 8, 0.6),
  action: towards(c.text, '#000000', c.light, x => x <= 12, 0.7),
  prompt: towards(c.text, c.light, c.light, x => x >= 4.6, 0.6),
});

const PALETTES: Palette<Colours>[] = [
  {
    id: 'earthy', name: { en: 'Earthy', 'zh-Hant': '大地' }, row: 'manyColours',
    centre: { light: '#FBF6EF', strong: '#D3C0AE', text: '#6B4F3D' },
    areas: areas([
      ['#CBD5AE', '#F0F3E5', '#4F5A2E'], // sage
      ['#EDD294', '#FBF4E0', '#76570F'], // wheat
      ['#EBBFA3', '#FBEEE5', '#844527'], // clay
      ['#B0D0C5', '#E6F2ED', '#2A5A4D'], // sea
      ['#E6BAC0', '#FAECEE', '#7F3B48'], // rose
      ['#B2CCDF', '#E8F1F7', '#2B526D'], // sky
      ['#CEC0DE', '#F2EDF7', '#554171'], // lilac
      ['#D5C9B9', '#F4F0EA', '#5B4B38'], // stone
    ]),
  },
  {
    id: 'sea', name: { en: 'Sea', 'zh-Hant': '海洋' }, row: 'manyColours',
    centre: { light: '#F5F9FA', strong: '#A9C0C8', text: '#34535E' },
    areas: areas([
      ['#BFD9D2', '#EEF5F3', '#31534A'],
      ['#A9CDD0', '#E8F2F2', '#29494C'],
      ['#B5D3E3', '#EBF3F7', '#284E62'],
      ['#C9DDC9', '#F0F6F0', '#375837'],
      ['#A8C2DA', '#E8EFF5', '#27425B'],
      ['#D6E3E6', '#F4F7F8', '#3B5A61'],
      ['#BCC6E0', '#EDF0F7', '#33436E'],
      ['#DCD6C4', '#F6F4EF', '#564E33'],
    ]),
  },
  {
    id: 'blossom', name: { en: 'Blossom', 'zh-Hant': '花開' }, row: 'manyColours',
    centre: { light: '#FDF6F5', strong: '#DDBDB9', text: '#6F4244' },
    areas: areas([
      ['#F0C6CB', '#FBF0F1', '#7D333C'],
      ['#F3D3BC', '#FCF3ED', '#6E482D'],
      ['#E3C1DA', '#F7EEF5', '#6F325F'],
      ['#F2DFB8', '#FBF6EC', '#67532A'],
      ['#D3C3E4', '#F3EFF8', '#58377B'],
      ['#E9B9B4', '#F9ECEB', '#6D322C'],
      ['#D9DDBD', '#F5F6ED', '#4F542B'],
      ['#E6CFC6', '#F8F2F0', '#6E4230'],
    ]),
  },
  oneColour('sage', { en: 'Sage', 'zh-Hant': '鼠尾草' }, '#A3B37C', '#CBD5AE', '#F0F3E5', '#333A22'),
  oneColour('sky', { en: 'Sky', 'zh-Hant': '天空' }, '#86ACC8', '#B2CCDF', '#E8F1F7', '#203646'),
  oneColour('rose', { en: 'Rose', 'zh-Hant': '玫瑰' }, '#D2939C', '#E6BAC0', '#FAECEE', '#512228'),
  oneColour('stone', { en: 'Stone', 'zh-Hant': '石頭' }, '#B8A68F', '#D5C9B9', '#F4F0EA', '#3D3327'),
  {
    id: 'paper', name: { en: 'Paper', 'zh-Hant': '白紙' }, row: 'oneColour',
    centre: { light: '#FFFFFF', strong: '#8A8178', text: '#4A443E' },
    areas: Array(8).fill({ strong: '#FFFFFF', light: '#FFFFFF', text: '#4A443E', edge: '#B8B0A6', mark: '#E8E3DC' }),
  },
];

export const THEMES: Theme[] = PALETTES.map(t => ({ ...t, centre: withTones(t.centre), areas: t.areas.map(withTones) }));

export const DEFAULT_THEME = 'earthy';
// A name this copy doesn't know, such as a theme removed later, gets the default
export const themeOf = (id: string): Theme => THEMES.find(t => t.id === id) ?? THEMES.find(t => t.id === DEFAULT_THEME)!;
