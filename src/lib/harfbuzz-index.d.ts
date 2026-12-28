// The parts of HarfBuzz (site/lib/harfbuzz-index.js) that the page uses.
export class Blob { constructor(data: ArrayBuffer); }
export class Face { constructor(blob: Blob, index?: number); }
export class Font {
  constructor(face: Face);
  glyphToPath(glyph: number): string;
}
export const Direction: { readonly LTR: number; readonly RTL: number };
export class Buffer {
  addText(text: string): void;
  guessSegmentProperties(): void;
  setDirection(direction: number): void;
  getGlyphInfos(): { codepoint: number; cluster: number }[];
  getGlyphPositions(): { xAdvance: number; xOffset: number; yOffset: number }[];
}
export function shape(font: Font, buffer: Buffer): void;
