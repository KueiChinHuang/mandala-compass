// The parts of bidi-js (site/lib/bidi.js) that the page uses: the order of text written from right to left.
export interface Levels { levels: Uint8Array; paragraphs: { start: number; end: number; level: number }[] }
export interface Bidi {
  getEmbeddingLevels(text: string): Levels;
  getReorderSegments(text: string, levels: Levels, start: number, end: number): [start: number, end: number][];
}
export default function bidiFactory(): Bidi;
