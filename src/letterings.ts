// The letterings for the sheet. To add one, put two font files in fonts/, with their licence, and add one entry here.
// tools/coverage.py then lists which characters the files hold. The page, PDF, PNG, SVG and JSON all read it from here.
//   regular, bold  file names in fonts/, without .ttf
//   extra          a line round each bold letter, as a part of its size, for a font whose bold is hardly bolder (optional)
// Characters a font doesn't have, such as Chinese or emoji, come from the fonts the page already uses.
export interface Lettering { id: string; name: string; regular: string; bold: string; extra?: number }

export const LETTERINGS: Lettering[] = [
  { id: 'clean', name: 'Clean', regular: 'DMSans-Regular', bold: 'DMSans-SemiBold' },
  { id: 'soft', name: 'Soft', regular: 'Nunito-Regular', bold: 'Nunito-SemiBold', extra: 0.03 },
  { id: 'airy', name: 'Airy', regular: 'MandalaRound-Regular', bold: 'MandalaRound-SemiBold' }, // Quicksand, renamed as its licence asks
  { id: 'bookish', name: 'Bookish', regular: 'MandalaSerif-Regular', bold: 'MandalaSerif-SemiBold' }, // Lora, renamed as its licence asks
  { id: 'storybook', name: 'Storybook', regular: 'Fraunces-Regular', bold: 'Fraunces-SemiBold' },
  { id: 'elegant', name: 'Elegant', regular: 'CormorantGaramond-Regular', bold: 'CormorantGaramond-SemiBold' }, // 1.25 times its usual size, to stay readable
  { id: 'handwritten', name: 'Handwritten', regular: 'Kalam-Regular', bold: 'Kalam-Bold' },
  { id: 'journal', name: 'Journal', regular: 'Caveat-Regular', bold: 'Caveat-SemiBold' }, // 1.35 times its usual size
];

export const DEFAULT_LETTERING = 'clean';
// A name this copy doesn't know gets the default
export const letteringOf = (id: string): Lettering => LETTERINGS.find(l => l.id === id) ?? LETTERINGS.find(l => l.id === DEFAULT_LETTERING)!;
