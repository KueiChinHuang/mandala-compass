// Draws the chart in the browser: a one-page PDF with real text, or an SVG or PNG picture.
// HarfBuzz shapes the text and trims the fonts; this file lays it out once and writes any of the three.
import bidiFactory from './lib/bidi.js';
import { CREDIT, DEFAULT_TITLE, PLACES } from './settings.js';
import { LETTERINGS, letteringOf } from './letterings.js';
import { themeOf } from './themes.js';

const PAPER = { letter: [792, 612], a4: [841.89, 595.28], a3: [1190.55, 841.89] };
// The two proportions of the chart, in points. bottom holds the credit line. Gaps are thin between cells and wide between areas.
//   head  how much of a cell its small title may take when something is written under it
//   size  the text sizes; item is for a cell with a small title, open for a cell or free space without one
const SHEET = { margin: 20, top: 46, titleAt: 13.9, bottom: 38, thin: 2.3, wide: 11.5, pad: 5.5, head: 0.55, size: { credit: 5, title: 15, centre: 10.5, name: 8, prompt: 5.6, item: 7.3, open: 7.5 } };
// Room for a pen: the words are smaller next to the cells and sit at the top, so the rest stays open.
// The page has the shape of A4 and A3, and it is all shapes and letters, so it can be printed or zoomed to any size.
const PEN = { margin: 20, top: 38, titleAt: 10, bottom: 42, thin: 2.6, wide: 12, pad: 5.5, head: 0.4, atTop: true, size: { credit: 5.5, title: 13, centre: 10, name: 8.5, prompt: 6.2, item: 7.8, open: 7.8 } };
const HEFT = 0.022; // what people write is a little bolder than the small titles, as on the page
const LINE = 1.28;
const PICTURE_WIDTH = 3456; // pixels
const READABLE = 5; // points; smaller text is still printed, and reported

const SMALL = ['NotoSans', 'NotoSansArabic', 'NotoSansHebrew', 'NotoSansThai'];
const SIGNS = ['NotoSansSymbols', 'NotoSansSymbols2', 'NotoSansMath', 'NotoEmoji'];
const TC = ['NotoSansTC-common', 'NotoSansTC'];
const BOLD = new Map(LETTERINGS.map(l => [l.regular, l.bold])), HEAVY = new Set(BOLD.values()); // other fonts are thickened a little instead
const PICTURE = 'picture'; // text no font here covers: drawn with the device's own fonts

const bidi = bidiFactory();
let enginePromise;
const fonts = new Map();

function engine() {
  enginePromise ??= (async () => {
    const [hb, cover, sub] = await Promise.all([
      import('./lib/harfbuzz-index.js'),
      load('fonts/coverage.json').then(r => r.json()),
      load('lib/harfbuzz-subset.wasm').then(r => r.arrayBuffer()).then(b => WebAssembly.instantiate(b)),
    ]);
    const sx = sub.instance.exports;
    sx._initialize();
    return { hb, sx, covers: Object.fromEntries(Object.entries(cover).map(([k, v]) => [k, ranges(v)])) };
  })().catch(e => { enginePromise = undefined; throw e; });
  return enginePromise;
}
async function load(path) {
  const r = await fetch(new URL(path, import.meta.url));
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r;
}
// "gap.length" pairs in base 36 to sorted [start, end] arrays
function ranges(s) {
  const from = [], to = [];
  let p = 0;
  for (const part of s.split(',')) {
    const [a, n = '0'] = part.split('.');
    const start = p + parseInt(a, 36);
    p = start + parseInt(n, 36);
    from.push(start); to.push(p);
  }
  return cp => {
    let lo = 0, hi = from.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (cp < from[mid]) hi = mid - 1; else if (cp > to[mid]) lo = mid + 1; else return true;
    }
    return false;
  };
}

function font(E, name) {
  if (!fonts.has(name)) {
    const p = load(`fonts/${name}.ttf`).then(r => r.arrayBuffer()).then(buf => {
      const face = new E.hb.Face(new E.hb.Blob(buf), 0), f = new E.hb.Font(face);
      const dv = new DataView(buf), table = {};
      for (let i = 0, n = dv.getUint16(4); i < n; i++) {
        const o = 12 + i * 16;
        table[String.fromCharCode(...new Uint8Array(buf, o, 4))] = dv.getUint32(o + 8);
      }
      const upem = dv.getUint16(table.head + 18), nh = dv.getUint16(table.hhea + 34);
      const box = [36, 38, 40, 42].map(k => Math.round(dv.getInt16(table.head + k) * 1000 / upem));
      return {
        name, buf, hbFont: f, upem, box,
        ascent: Math.round(dv.getInt16(table.hhea + 4) * 1000 / upem), descent: Math.round(dv.getInt16(table.hhea + 6) * 1000 / upem),
        width: g => dv.getUint16(table.hmtx + 4 * Math.min(g, nh - 1)) / upem,
      };
    });
    p.catch(() => fonts.delete(name));
    fonts.set(name, p);
  }
  return fonts.get(name);
}

// ---------- Text to lines ----------

const cut = (() => {
  if (!globalThis.Intl?.Segmenter) return t => Array.from(t);
  const s = new Intl.Segmenter('en', { granularity: 'grapheme' });
  return t => Array.from(s.segment(t), x => x.segment);
})();
const IGNORED = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFE00-\uFE0F\uFEFF\u00AD]|[\u{E0020}-\u{E007F}]/u;
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|[0-9#*]\uFE0F?\u20E3|\p{RI}/u;
const EAST = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Bopomofo}\u3000-\u303F\uFF00-\uFFEF]/u;
const NO_START = /^[、。，．！？：；」』）】》〉〕］｝”’…‥・ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ,.!?:;)\]}%]/u;
const NO_END = /[「『（【《〈〔［｛“‘([{]$/u;
const WORDLESS = /[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

function chooseFonts(E, text, bold, lettering) {
  const has = (n, g) => { for (const c of g) if (!IGNORED.test(c) && !E.covers[n](c.codePointAt(0))) return false; return true; };
  let east = [...TC, 'NotoSansJP', 'NotoSansKR', 'NotoSansSC'];
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) east = ['NotoSansJP', ...TC, 'NotoSansKR', 'NotoSansSC'];
  else if (/\p{Script=Hangul}/u.test(text)) east = ['NotoSansKR', ...TC, 'NotoSansJP', 'NotoSansSC'];
  else if (Array.from(text).some(c => /\p{Script=Han}/u.test(c) && !E.covers.NotoSansTC(c.codePointAt(0)))) east = ['NotoSansSC', ...TC, 'NotoSansJP', 'NotoSansKR'];
  const order = [...new Set([lettering.regular, LETTERINGS[0].regular]), ...SMALL, ...east, ...SIGNS], emojiFirst = ['NotoEmoji', ...order];
  return g => {
    const n = (EMOJI.test(g) ? emojiFirst : order).find(k => has(k, g)) ?? PICTURE;
    return (bold && BOLD.get(n)) || n;
  };
}

function breaksAfter(parts, text) {
  const ends = new Set();
  if (WORDLESS.test(text) && globalThis.Intl?.Segmenter)
    for (const w of new Intl.Segmenter('th', { granularity: 'word' }).segment(text)) ends.add(w.index + w.segment.length);
  return parts.map((p, i) => {
    const next = parts[i + 1];
    if (!next) return true;
    if (/^[ \t\u3000]$/.test(p.s)) return !/^[ \t\u3000]$/.test(next.s);
    if (/^[ \t]$/.test(next.s)) return false;
    if (NO_START.test(next.s) || NO_END.test(p.s)) return false;
    if (/^[-–—\/\u200B]$/.test(p.s) && i > 0 && !/^\d/.test(next.s)) return true;
    if (EAST.test(p.s) || EAST.test(next.s)) return true;
    return ends.has(p.at + p.s.length) && WORDLESS.test(p.s) && WORDLESS.test(next.s);
  });
}

function shape(E, f, text, rtl) {
  const b = new E.hb.Buffer();
  b.addText(text);
  b.guessSegmentProperties();
  b.setDirection(rtl ? E.hb.Direction.RTL : E.hb.Direction.LTR);
  E.hb.shape(f.hbFont, b);
  const pos = b.getGlyphPositions();
  return b.getGlyphInfos().map((g, i) => ({
    g: g.codepoint, c: g.cluster, a: pos[i].xAdvance / f.upem, x: pos[i].xOffset / f.upem, y: pos[i].yOffset / f.upem,
  }));
}

let pen;
function pictureWidth(text, bold) {
  pen ??= document.createElement('canvas').getContext('2d');
  pen.font = `${bold ? 600 : 400} 100px sans-serif`;
  return pen.measureText(text).width / 100;
}

// Everything about a text that does not depend on its size
async function prepare(E, raw, bold, lettering) {
  const clean = raw.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, '');
  const pick = chooseFonts(E, clean, bold, lettering), paras = [];
  for (const text of clean.replace(/\s+$/, '').split('\n')) {
    const levels = bidi.getEmbeddingLevels(text);
    const parts = [];
    let at = 0;
    for (const s of cut(text)) {
      let name = pick(s);
      // a space stays with the script before it, so Arabic or Thai runs are not chopped up
      if (s === ' ' && parts.length && ![PICTURE, ...SIGNS].includes(parts.at(-1).font) && E.covers[parts.at(-1).font](32)) name = parts.at(-1).font;
      parts.push({ s, at, font: name, level: levels.levels[at], w: 0 });
      at += s.length;
    }
    for (let i = 0; i < parts.length;) {
      let j = i + 1;
      while (j < parts.length && parts[j].font === parts[i].font && parts[j].level === parts[i].level) j++;
      const run = parts.slice(i, j), str = run.map(p => p.s).join('');
      if (run[0].font === PICTURE) for (const p of run) p.w = pictureWidth(p.s, bold);
      else {
        const f = await font(E, run[0].font), adv = new Float64Array(str.length + 1);
        for (const g of shape(E, f, str, run[0].level & 1)) adv[g.c] += g.a;
        for (const p of run) for (let k = p.at - run[0].at, e = k + p.s.length; k < e; k++) p.w += adv[k];
      }
      i = j;
    }
    const ok = breaksAfter(parts, text);
    parts.forEach((p, i) => { p.brk = ok[i]; });
    paras.push({ text, levels, parts, rtl: (levels.paragraphs[0]?.level ?? 0) & 1 });
  }
  return { paras, bold };
}

function wrap(prep, width) { // width in ems
  const lines = [];
  let broken = false;
  for (const p of prep.paras) {
    let start = 0, w = 0, last = -1;
    for (let i = 0; i < p.parts.length; i++) {
      const c = p.parts[i];
      if (w + c.w > width + 1e-6 && i > start && c.s !== ' ') {
        let end = last >= start ? last + 1 : i;
        if (last < start) broken = true;
        lines.push({ p, from: start, to: end });
        start = end; last = -1; w = 0;
        i = end - 1;
        continue;
      }
      w += c.w;
      if (c.brk) last = i;
    }
    lines.push({ p, from: start, to: p.parts.length });
  }
  return { lines, broken };
}

function fit(prep, w, h, base) {
  const at = s => { const r = wrap(prep, w / s); return { ...r, size: s, ok: r.lines.length * s * LINE <= h + 0.01 }; };
  for (let s = base; s >= READABLE; s -= 0.25) { const r = at(s); if (r.ok && !r.broken) return r; }
  for (let s = base; s >= READABLE; s -= 0.25) { const r = at(s); if (r.ok) return r; }
  for (let s = READABLE * 0.94; ; s *= 0.94) { const r = at(s); if (r.ok) return { ...r, tiny: true }; }
}

// ---------- PDF ----------

const num = n => (Math.abs(n) < 5e-4 ? '0' : String(+n.toFixed(3)));
const hex4 = n => n.toString(16).padStart(4, '0');
const utf16 = s => { let h = ''; for (let i = 0; i < s.length; i++) h += hex4(s.charCodeAt(i)); return h; };
const rgb = c => [1, 3, 5].map(i => num(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
const latin = s => Uint8Array.from(s, c => c.charCodeAt(0));

function box(x, y, w, h, r) {
  const k = r * 0.4477, n = (...a) => a.map(num).join(' ');
  return `M ${n(x + r, y)} L ${n(x + w - r, y)} C ${n(x + w - k, y, x + w, y + k, x + w, y + r)} L ${n(x + w, y + h - r)} ` +
    `C ${n(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h)} L ${n(x + r, y + h)} C ${n(x + k, y + h, x, y + h - k, x, y + h - r)} ` +
    `L ${n(x, y + r)} C ${n(x, y + k, x + k, y, x + r, y)} Z`;
}
// the same path in PDF's order: numbers first, then the letter
const pdfPath = d => d.replace(/([MLC]) ([^MLCZ]+)/g, (_, c, n) => `${n.trim()} ${c.toLowerCase()} `).replace('Z', 'h');


async function squeeze(bytes) {
  if (!globalThis.CompressionStream) return null;
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}

class Writer {
  constructor() { this.objects = []; }
  reserve() { return this.objects.push(null); }
  set(id, ...chunks) { this.objects[id - 1] = chunks; return id; }
  add(...chunks) { return this.set(this.reserve(), ...chunks); }
  async stream(bytes, dict = '') {
    const z = await squeeze(bytes), body = z ?? bytes;
    return this.add(`<< ${dict}${z ? ' /Filter /FlateDecode' : ''} /Length ${body.length} >>\nstream\n`, body, '\nendstream');
  }
  finish(root, info) {
    const out = [latin('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n')], at = [];
    let n = out[0].length;
    const put = c => { const b = typeof c === 'string' ? latin(c) : c; out.push(b); n += b.length; };
    this.objects.forEach((o, i) => { at.push(n); put(`${i + 1} 0 obj\n`); o.forEach(put); put('\nendobj\n'); });
    const x = n;
    put(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n` + at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join(''));
    put(`trailer\n<< /Size ${at.length + 1} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${x}\n%%EOF\n`);
    return new Blob(out, { type: 'application/pdf' });
  }
}

function trimFont(E, f, glyphs) {
  const { sx } = E, heap = () => new Uint8Array(sx.memory.buffer);
  const ptr = sx.malloc(f.buf.byteLength);
  heap().set(new Uint8Array(f.buf), ptr);
  const blob = sx.hb_blob_create(ptr, f.buf.byteLength, 2, 0, 0), face = sx.hb_face_create(blob, 0);
  sx.hb_blob_destroy(blob);
  const input = sx.hb_subset_input_create_or_fail();
  // no hinting, keep glyph ids, keep .notdef outline, do not follow layout rules
  sx.hb_subset_input_set_flags(input, 0x1 | 0x2 | 0x40 | 0x200);
  const set = sx.hb_subset_input_glyph_set(input);
  for (const g of glyphs) sx.hb_set_add(set, g);
  const drop = sx.hb_subset_input_set(input, 3);
  for (const t of ['GSUB', 'GPOS', 'GDEF', 'OS/2', 'name', 'post', 'cmap']) sx.hb_set_add(drop, [...t].reduce((a, c) => (a << 8) + c.charCodeAt(0), 0));
  const res = sx.hb_subset_or_fail(face, input);
  sx.hb_subset_input_destroy(input);
  let out = null;
  if (res) {
    const b = sx.hb_face_reference_blob(res), o = sx.hb_blob_get_data(b, 0);
    out = heap().slice(o, o + sx.hb_blob_get_length(b));
    sx.hb_blob_destroy(b); sx.hb_face_destroy(res);
  }
  sx.hb_face_destroy(face); sx.free(ptr);
  if (!out?.length) throw new Error('Could not prepare a font');
  return out;
}

// Text no font here covers, drawn with the device's own fonts at k pixels per point
function paint({ str, w }, s, colour, bold) {
  const k = Math.min(8, 4000 / Math.max(1, w * s)), c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.max(1, Math.ceil(w * s * k)); c.height = Math.ceil(s * 1.5 * k); c.k = k;
  g.font = `${bold ? 600 : 400} ${s * k}px sans-serif`; g.fillStyle = colour; g.textBaseline = 'alphabetic';
  g.fillText(str, 0, s * 1.1 * k);
  return c;
}

class Page {
  constructor(E, height, lettering, form = SHEET) { this.lettering = lettering; this.E = E; this.H = height; this.ops = []; this.used = new Map(); this.pictures = []; this.pad = form.pad; this.atTop = form.atTop; }
  // An outline is drawn inside the tile, so tiles keep their size in every theme
  tile(x, y, w, h, fill, edge, line = 0.7) { const d = edge ? line / 2 + 0.1 : 0; this.cell(x + d, y + d, w - d * 2, h - d * 2, fill, edge, line); }
  cell(x, y, w, h, fill, stroke, line) {
    this.ops.push(`${rgb(fill)} rg`);
    if (stroke) this.ops.push(`${rgb(stroke)} RG ${num(line)} w ${pdfPath(box(x, this.H - y - h, w, h, 4))} B`);
    else this.ops.push(`${pdfPath(box(x, this.H - y - h, w, h, 4))} f`);
  }
  async text(raw, x, y, w, h, colour, base, bold, centred, heft = 0) { // heft: a thin line round each letter, for a weight in between
    this.height = 0; // how much of the cell the text took
    if (!raw.trim()) return false;
    const prep = await prepare(this.E, raw, bold, this.lettering);
    const { pad } = this, iw = w - pad * 2, ih = h - pad * 1.7, r = fit(prep, iw, ih, base), s = r.size;
    let top = centred && !this.atTop ? y + (h - r.lines.length * s * LINE) / 2 : y + pad * 0.8;
    for (const ln of r.lines) {
      await this.line(ln, x + pad, this.H - (top + s * (LINE / 2 + 0.35)), iw, s, colour, bold, centred, heft);
      top += s * LINE;
    }
    this.height = top - y;
    return !!r.tiny;
  }
  async line({ p, from, to }, x, y, width, s, colour, bold, centred, heft) {
    while (to > from && p.parts[to - 1].s === ' ') to--;
    if (to <= from) return;
    const parts = p.parts.slice(from, to), a = parts[0].at, z = parts.at(-1).at + parts.at(-1).s.length;
    const order = parts.map((_, i) => i);
    for (const [b, e] of bidi.getReorderSegments(p.text, p.levels, a, z - 1)) {
      let i = parts.findIndex(q => q.at >= b), j = parts.findLastIndex(q => q.at <= e);
      // positions are logical; reverse them where they sit in the visual order
      const spots = order.map((v, k) => (v >= i && v <= j ? k : -1)).filter(k => k >= 0);
      for (let m = spots[0], n = spots.at(-1); m < n; m++, n--) [order[m], order[n]] = [order[n], order[m]];
    }
    const runs = [];
    for (const i of order) {
      const q = parts[i], last = runs.at(-1);
      if (last && last.font === q.font && last.level === q.level && Math.abs(last.items.at(-1) - i) === 1) last.items.push(i);
      else runs.push({ font: q.font, level: q.level, items: [i] });
    }
    for (const r of runs) {
      const str = [...r.items].sort((m, n) => m - n).map(i => parts[i].s).join('');
      if (r.font === PICTURE) { r.str = str; r.w = pictureWidth(str, bold); continue; }
      r.f = await font(this.E, r.font);
      r.str = str;
      r.glyphs = shape(this.E, r.f, str, r.level & 1);
      r.w = r.glyphs.reduce((t, g) => t + g.a, 0);
    }
    const spare = width - runs.reduce((t, r) => t + r.w, 0) * s;
    let cx = centred ? x + spare / 2 : p.rtl ? x + spare : x;
    for (const r of runs) {
      if (r.f) this.glyphRun(r, cx, y, s, colour, bold ? (HEAVY.has(r.font) ? 0 : 0.035) : heft);
      else await this.picture(r, cx, y, s, colour, bold);
      cx += r.w * s;
    }
  }
  glyphRun({ f, str, glyphs }, x, y, s, colour, outline) { // outline: as a part of the text's size
    let u = this.used.get(f.name);
    if (!u) this.used.set(f.name, u = { f, id: `F${this.used.size + 1}`, glyphs: new Map([[0, '']]) });
    // which characters each glyph stands for, so the text can be searched and copied
    const starts = [...new Set(glyphs.map(g => g.c))].sort((a, b) => a - b), seen = new Set();
    let plain = true;
    for (const g of glyphs) {
      const own = seen.has(g.c) ? '' : str.slice(g.c, starts[starts.indexOf(g.c) + 1] ?? str.length);
      if (seen.has(g.c)) plain = false;
      seen.add(g.c);
      if (!u.glyphs.has(g.g)) u.glyphs.set(g.g, own);
      else if (u.glyphs.get(g.g) !== own) plain = false;
    }
    const o = this.ops;
    if (!plain) o.push(`/Span << /ActualText <FEFF${utf16(str)}> >> BDC`);
    o.push(`BT /${u.id} ${num(s)} Tf ${rgb(colour)} rg` + (outline ? ` 2 Tr ${rgb(colour)} RG ${num(s * outline)} w` : ' 0 Tr'), `1 0 0 1 ${num(x)} ${num(y)} Tm`);
    let pos = 0, at = 0, rise = 0, tj = '';
    const flush = () => { if (tj) o.push(`[${tj}] TJ`); tj = ''; };
    for (const g of glyphs) {
      if (Math.abs(g.y - rise) > 1e-4) { flush(); rise = g.y; o.push(`${num(rise * s)} Ts`); }
      const d = pos + g.x - at;
      if (Math.abs(d) > 5e-4) tj += num(-d * 1000);
      tj += `<${hex4(g.g)}>`;
      at = pos + g.x + f.width(g.g);
      pos += g.a;
    }
    flush();
    if (rise) o.push('0 Ts');
    o.push('ET');
    if (!plain) o.push('EMC');
  }
  async picture(run, x, y, s, colour, bold) {
    const { str } = run, c = paint(run, s, colour, bold), { width: cw, height: ch, k } = c;
    const d = c.getContext('2d').getImageData(0, 0, cw, ch).data, col = new Uint8Array(cw * ch * 3), alpha = new Uint8Array(cw * ch);
    for (let i = 0; i < alpha.length; i++) { col.set(d.subarray(i * 4, i * 4 + 3), i * 3); alpha[i] = d[i * 4 + 3]; }
    const id = `P${this.pictures.length + 1}`;
    this.pictures.push({ id, cw, ch, col, alpha });
    this.ops.push(`/Span << /ActualText <FEFF${utf16(str)}> >> BDC q ${num(cw / k)} 0 0 ${num(ch / k)} ${num(x)} ${num(y - s * 0.4)} cm /${id} Do Q EMC`);
  }
}

// The same page, kept as shapes for a picture. Letters become outlines, so they look the same everywhere.
class Shapes extends Page {
  cell(x, y, w, h, fill, stroke, line) { this.ops.push({ d: box(x, y, w, h, 4), fill, stroke, line }); }
  glyphRun({ f, glyphs }, x, y, s, colour, outline) { // outline: as a part of the text's size
    f.paths ??= new Map();
    const k = s / f.upem;
    let d = '', pos = 0;
    for (const g of glyphs) {
      if (!f.paths.has(g.g)) f.paths.set(g.g, f.hbFont.glyphToPath(g.g));
      const gx = x + (pos + g.x) * s, gy = this.H - y - g.y * s;
      d += f.paths.get(g.g).replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, a, b) => `${+(gx + a * k).toFixed(2)} ${+(gy - b * k).toFixed(2)} `);
      pos += g.a;
    }
    if (d) this.ops.push({ d, fill: colour, stroke: outline ? colour : null, line: s * outline });
  }
  async picture(run, x, y, s, colour, bold) {
    const image = paint(run, s, colour, bold);
    this.ops.push({ image, x, y: this.H - y - s * 1.1, w: image.width / image.k, h: image.height / image.k });
  }
}

export async function makePicture(doc, type) { // 'svg' or 'png'
  const E = await engine(), [W, H] = PAPER.letter, page = new Shapes(E, H, letteringOf(doc.lettering)), scale = PICTURE_WIDTH / W;
  const small = await layOut(page, doc, W, H);
  if (type === 'svg') {
    const body = page.ops.map(o => (o.image
      ? `<image x="${num(o.x)}" y="${num(o.y)}" width="${num(o.w)}" height="${num(o.h)}" href="${o.image.toDataURL('image/png')}"/>`
      : `<path d="${o.d.trim()}" fill="${o.fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${num(o.line)}" stroke-linejoin="round"` : ''}/>`));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PICTURE_WIDTH}" height="${Math.round(H * scale)}" viewBox="0 0 ${W} ${H}">\n<title>${titleOf(doc).replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u001f\ufffe\uffff]/g, ' ')}</title>\n<rect width="${W}" height="${H}" fill="#FFFFFF"/>\n${body.join('\n')}\n</svg>\n`;
    return { blob: new Blob([svg], { type: 'image/svg+xml' }), small };
  }
  const c = document.createElement('canvas');
  c.width = PICTURE_WIDTH; c.height = Math.round(H * scale);
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height);
  g.scale(scale, scale); g.lineJoin = 'round';
  for (const o of page.ops) {
    if (o.image) { g.drawImage(o.image, o.x, o.y, o.w, o.h); continue; }
    const p = new Path2D(o.d);
    g.fillStyle = o.fill; g.fill(p);
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.line; g.stroke(p); }
  }
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('Could not make the picture');
  return { blob, small };
}

const titleOf = doc => doc.title.trim() || DEFAULT_TITLE;

async function layOut(page, doc, W, H, form = SHEET) { // returns the places whose text prints small
  const small = [], { areas, centre } = themeOf(doc.theme), { margin, thin, wide, top, bottom, pad, size } = form;
  const cw = (W - margin * 2 - thin * 6 - wide * 2) / 9, ch = (H - top - bottom - thin * 6 - wide * 2) / 9;
  const bw = cw * 3 + thin * 2, bh = ch * 3 + thin * 2;
  const spot = (px, py, i) => [px + (i % 3) * (cw + thin), py + Math.floor(i / 3) * (ch + thin)];
  const cell = (...tile) => page.tile(...tile);
  const corner = i => [margin + (i % 3) * (bw + wide), top + Math.floor(i / 3) * (bh + wide)];

  if (await page.text(titleOf(doc), margin, form.titleAt, W - margin * 2, 26.2, centre.text, size.title, true, true)) small.push('the title');
  const [mx, my] = corner(4);
  const [ox, oy] = spot(mx, my, 4);
  cell(ox, oy, cw, ch, centre.light, centre.strong, 1.2);
  if (await page.text(doc.centre, ox, oy, cw, ch, centre.text, size.centre, true, true)) small.push('the centre');

  for (const [i, area] of doc.areas.entries()) {
    const c = areas[i], label = area.name.trim() || `area ${i + 1}`;
    const [bx, by] = corner(PLACES[i]), [cx, cy] = spot(mx, my, PLACES[i]), [nx, ny] = spot(bx, by, 4);
    cell(cx, cy, cw, ch, c.strong, c.edge);
    if (await page.text(area.name, cx, cy, cw, ch, c.text, size.name, true, true)) small.push(`the name of area ${i + 1}`);
    if (area.free) {
      const nh = ch * 0.5;
      cell(bx, by, bw, nh, c.strong, c.edge);
      await page.text(area.name, bx, by, bw, nh, c.text, size.name, true, true);
      cell(bx, by + nh + thin, bw, bh - nh - thin, c.light, c.edge);
      if (await page.text(area.freeText, bx, by + nh + thin, bw, bh - nh - thin, c.action, size.open, false, false, HEFT)) small.push(`the free space in ${label}`);
    } else {
      cell(nx, ny, cw, ch, c.strong, c.edge);
      await page.text(area.name, nx, ny, cw, ch, c.text, size.name, true, true);
      for (const [k, item] of area.items.entries()) {
        const [x, y] = spot(bx, by, PLACES[k]);
        cell(x, y, cw, ch, c.light, c.edge);
        const head = doc.prompts[k].trim();
        const a = await page.text(head, x, y, cw, item.trim() ? ch * form.head : ch, c.prompt, size.prompt, false), used = Math.max(0, page.height - pad * 0.5);
        const b = await page.text(item, x, y + used, cw, ch - used, c.action, head ? size.item : size.open, false, false, HEFT);
        if (a || b) small.push(`“${head || `place ${k + 1}`}” in ${label}`);
      }
    }
  }

  await page.text(CREDIT, margin, H - bottom + 7.4, W - margin * 2, 16, '#857264', size.credit, false, true); // clear of the chart, and of the edge printers can't reach
  return small;
}

// paper is 'letter' or 'a4'; 'pen' is the one with room to write, which has no paper size of its own
export async function makePDF(doc, paper) {
  const E = await engine(), form = paper === 'pen' ? PEN : SHEET, [W, H] = PAPER[paper] ?? PAPER.a3;
  const page = new Page(E, H, letteringOf(doc.lettering), form), small = await layOut(page, doc, W, H, form);
  const w = new Writer(), fontRefs = [], picRefs = [];
  for (const u of page.used.values()) {
    const { f } = u, ids = [...u.glyphs.keys()].sort((a, b) => a - b);
    const tag = [...u.id.padStart(6, 'A')].map(c => (/\d/.test(c) ? String.fromCharCode(65 + +c) : c)).join('');
    const name = `${tag}+${f.name}`, bytes = trimFont(E, f, ids);
    const file = await w.stream(bytes, `/Length1 ${bytes.length}`);
    const desc = w.add(`<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [${f.box.join(' ')}] /ItalicAngle 0 /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight 700 /StemV 80 /FontFile2 ${file} 0 R >>`);
    const cid = w.add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /CIDToGIDMap /Identity /DW 1000 /W [${ids.map(g => `${g} [${num(f.width(g) * 1000)}]`).join(' ')}] >>`);
    const pairs = ids.filter(g => u.glyphs.get(g)).map(g => `<${hex4(g)}> <${utf16(u.glyphs.get(g))}>`);
    let map = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
    for (let i = 0; i < pairs.length; i += 100) { const t = pairs.slice(i, i + 100); map += `${t.length} beginbfchar\n${t.join('\n')}\nendbfchar\n`; }
    const uni = await w.stream(latin(map + 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'));
    fontRefs.push(`/${u.id} ${w.add(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${uni} 0 R >>`)} 0 R`);
  }
  for (const p of page.pictures) {
    const size = `/Type /XObject /Subtype /Image /Width ${p.cw} /Height ${p.ch} /BitsPerComponent 8`;
    const mask = await w.stream(p.alpha, `${size} /ColorSpace /DeviceGray`);
    picRefs.push(`/${p.id} ${await w.stream(p.col, `${size} /ColorSpace /DeviceRGB /SMask ${mask} 0 R`)} 0 R`);
  }
  const content = await w.stream(latin(page.ops.join('\n'))), pages = w.reserve();
  const leaf = w.add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << ${fontRefs.join(' ')} >> /XObject << ${picRefs.join(' ')} >> >> /Contents ${content} 0 R >>`);
  w.set(pages, `<< /Type /Pages /Kids [${leaf} 0 R] /Count 1 >>`);
  const root = w.add(`<< /Type /Catalog /Pages ${pages} 0 R /ViewerPreferences << /DisplayDocTitle true >> >>`);
  const info = w.add(`<< /Title <FEFF${utf16(titleOf(doc))}> >>`);
  return { blob: w.finish(root, info), small, pictures: page.pictures.length };
}
