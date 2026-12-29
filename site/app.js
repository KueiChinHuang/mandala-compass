import { APP_NAME, CREDIT, PLACES, WORD, CENTRE_PLACEHOLDER, DEFAULT_TITLE, BLANK_HINT } from './settings.js';
import { LETTERINGS, letteringOf } from './letterings.js';
import { THEMES, themeOf } from './themes.js';
import { blank, CLEAR, fileName, hasWords, LONGEST, markdown, read, write } from './file.js';
import { closePanel, isOpen, openPanel } from './popover.js';

const $ = id => document.getElementById(id);
const app = $('app');
let doc = blank();
const exported = new Set([write(doc)]); // every state that is also in a JSON file, and the blank page
let sel = { area: null, item: null }; // what the controls act on
let open = null;                  // the one area shown on its own, or null for the whole chart
let tab = 'areas';                // phones: 'areas' or 'prompts'
let wide = null;                  // the full chart, or the phone layout

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') for (const [e, f] of Object.entries(v)) n.addEventListener(e, f);
    else if (k === 'data') Object.assign(n.dataset, v);
    else if (k in n && k !== 'style') n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.filter(x => x != null));
  return n;
};
// A tinted part of the page points at the colours of its place; paintTheme() says what those are.
const TONES = ['strong', 'light', 'text', 'name', 'action', 'prompt', 'edge', 'mark'];
const tint = (n, place) => { for (const k of TONES) n.style.setProperty(`--${k}`, `var(--${place}-${k})`); return n; };
const tintCentre = n => tint(n, 'centre');
function paintTheme() {
  const { areas, centre } = themeOf(doc.theme);
  for (const [place, c] of Object.entries({ ...areas, centre }))
    for (const k of TONES) document.documentElement.style.setProperty(`--${place}-${k}`, c[k] ?? (k === 'mark' ? c.strong : 'transparent'));
}
// Each font is known from the start, but its file loads only when something is first written in it.
const family = l => `"Sheet ${l.id}"`;
for (const l of LETTERINGS)
  for (const [weight, file] of [['400', l.regular], ['600', l.bold]])
    document.fonts.add(new FontFace(`Sheet ${l.id}`, `url(${new URL(`fonts/${file}.ttf`, import.meta.url)})`, { weight, display: 'swap' }));
let lettered = null;
function paintLettering() {
  if (lettered === doc.lettering) return;
  lettered = doc.lettering;
  const f = family(letteringOf(lettered)), now = lettered;
  document.documentElement.style.setProperty('--lettering', f);
  document.documentElement.style.setProperty('--extra', `${letteringOf(lettered).extra ?? 0}em`);
  // widths differ, so fit the text again once the font is here
  Promise.all(['400', '600'].map(w => document.fonts.load(`${w} 16px ${f}`))).catch(() => {}).then(() => { if (wide && now === doc.lettering) fitAll(); });
}
const title = i => doc.areas[i].name.trim() || `Area ${i + 1}`;
const Word = WORD.one[0].toUpperCase() + WORD.one.slice(1);
const promptName = k => doc.prompts[k].trim() || `${Word} ${k + 1}`;
const changed = () => hasWords(doc) && !exported.has(write(doc));
let example = null; // the example sheet as it was opened; until it is changed, there is nothing of the person's own in it
const written = () => hasWords(doc) && write(doc) !== example;
const say = t => { $('live').textContent = ''; setTimeout(() => { $('live').textContent = t; }, 30); };

// ---------- Undo ----------
let current = write(doc), lastField = null, lastTime = 0;
const past = [], future = [];
// Call after every change. Typing in one field without a pause counts as one step.
function log(fieldId = null) {
  const now = write(doc);
  if (now === current) return;
  if (!fieldId || fieldId !== lastField || Date.now() - lastTime > 1200) past.push(current);
  if (past.length > 200) past.shift();
  future.length = 0;
  current = now; lastField = fieldId; lastTime = Date.now();
}
function travel(from, to, word) {
  if (!from.length) return;
  to.push(current);
  current = from.pop(); lastField = null;
  doc = read(current);
  const id = document.activeElement?.id;
  sel = { area: null, item: null };
  render();
  $(id)?.focus({ preventScroll: true });
  say(word);
}
const undo = () => travel(past, future, 'Undone');
const redo = () => travel(future, past, 'Redone');
$('undo').onclick = undo;
$('redo').onclick = redo;
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase();
  if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) redo(); else undo(); }
});

let toastTimer;
function toast(text, stay) {
  $('toast').firstElementChild.textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  if (!stay) toastTimer = setTimeout(() => { $('toast').hidden = true; }, 9000);
}
$('toast').lastElementChild.onclick = () => { $('toast').hidden = true; };

function ask(head, text, yes) {
  $('ask-title').textContent = head; $('ask-text').textContent = text; $('ask-yes').textContent = yes;
  const d = $('ask');
  d.showModal();
  $('ask-no').focus();
  return new Promise(done => {
    const end = v => { d.onclose = null; d.close(); done(v); };
    $('ask-yes').onclick = () => end(true);
    $('ask-no').onclick = () => end(false);
    d.onclose = () => done(false);
  });
}

// ---------- Moving ----------
// The two trade places, so the rest of the chart stays where it is.
function swapAreas(a, b) {
  if (a === b || b < 0 || b > 7) return;
  const x = doc.areas;
  [x[a], x[b]] = [x[b], x[a]];
  sel = { area: b, item: null };
  if (open !== null) open = open === a ? b : open === b ? a : open;
  log();
  render();
  say(`${title(b)} is now in place ${b + 1} of 8`);
}
// A title is shared, so it moves in every area and takes what is written under it along.
function swapPrompts(area, a, b) {
  if (a === b || b < 0 || b > 7) return;
  for (const x of [doc.prompts, ...doc.areas.map(r => r.items)]) [x[a], x[b]] = [x[b], x[a]];
  sel = { area, item: b };
  log();
  render();
  say(`${promptName(b)} moved to place ${b + 1} of 8 in every area`);
}
const moveBy = (area, item, d) => (item === null ? swapAreas(area, area + d) : swapPrompts(area, item, item + d));

function setFree(i, on) {
  doc.areas[i].free = on;
  log();
  sel = { area: i, item: null };
  render();
  say(on ? 'Free space on. What you wrote is kept.' : 'Free space off. What you wrote is back.');
}

const DOTS = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5" cy="3" r="1.5"/><circle cx="11" cy="3" r="1.5"/><circle cx="5" cy="8" r="1.5"/><circle cx="11" cy="8" r="1.5"/><circle cx="5" cy="13" r="1.5"/><circle cx="11" cy="13" r="1.5"/></svg>';
const GROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9 2h5v5h-1.7V4.9L9.6 7.6 8.4 6.4l2.7-2.7H9zM7 14H2V9h1.7v2.1l2.7-2.7 1.2 1.2-2.7 2.7H7z"/></svg>';
function grip(area, item, twin = '') {
  const what = item === null ? title(area) : `${promptName(item)} in every area`;
  const b = el('button', { type: 'button', className: 'grip', id: `grip-${area}-${item ?? 'name'}${twin}`, 'aria-label': `Move ${what}. Drag, use the arrow keys, or press for buttons.`, title: item === null ? 'Drag to move, or click for buttons' : 'Drag to move in every area, or click for buttons' });
  b.innerHTML = DOTS; // fixed drawing, no typed text
  b.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    moveBy(area, item, d);
    const to = (item ?? area) + d;
    $(item === null ? `grip-${to}-name${twin}` : `grip-${area}-${to}`)?.focus();
  });
  b.addEventListener('pointerdown', e => drag(e, b, area, item));
  b.addEventListener('click', () => { if (wide && !dragged) { if (isOpen(b)) closePanel(true); else openMoves(b, area, item, twin); } });
  return b;
}

// Move buttons beside the dots, for a tap or a key press instead of a drag
let dragged = false;
function openMoves(b, area, item, twin, want = 0) {
  pick(area, item);
  const at = item ?? area;
  const btn = (d, text) => el('button', { type: 'button', id: `pop-${d}`, textContent: text, disabled: at + d < 0 || at + d > 7, on: { click: () => {
    moveBy(area, item, d);
    const to = item === null ? [area + d, null] : [area, item + d];
    openMoves($(`grip-${to[0]}-${to[1] ?? 'name'}${twin}`), ...to, twin, d);
  } } });
  const box = el('div', { className: 'pop moving', role: 'group', 'aria-label': `Move ${item === null ? title(area) : promptName(item)}` },
    el('span', { textContent: item === null ? 'Move this area' : 'Move in every area' }), btn(-1, '← Earlier'), btn(1, 'Later →'));
  const sheet = app.querySelector('.sheet');
  sheet.append(box);
  const g = b.getBoundingClientRect(), s = sheet.getBoundingClientRect();
  const below = g.bottom + box.offsetHeight + 12 < innerHeight;
  box.style.left = `${Math.min(Math.max(g.right - s.left - box.offsetWidth, 6), s.width - box.offsetWidth - 6)}px`;
  box.style.top = `${below ? g.bottom - s.top + 4 : g.top - s.top - box.offsetHeight - 4}px`;
  openPanel(b, box, () => box.remove());
  const all = [...box.querySelectorAll('button:not(:disabled)')];
  (all.find(x => x.id === `pop-${want}`) ?? all[0]).focus({ preventScroll: true });
}

function drag(e, handle, area, item) {
  dragged = false;
  if (e.button) return;
  e.preventDefault();
  const kind = item === null ? 'area' : 'prompt';
  const x0 = e.clientX, y0 = e.clientY;
  let chip, over = null, scroll = 0, last = e, frame;
  const same = n => (n ? item === null ? [n] : app.querySelectorAll(`[data-kind="prompt"][data-at="${n.dataset.at}"]`) : []); // a title lights up in every area
  const paint = (n, cls, on) => { for (const m of same(n)) m.classList.toggle(cls, on); };
  const from = handle.closest(`[data-kind="${kind}"]`);
  const look = () => {
    const t = document.elementFromPoint(last.clientX, last.clientY)?.closest(`[data-kind="${kind}"]`);
    const next = t && t !== from && +t.dataset.at !== (item ?? area) ? t : null;
    if (next !== over) { paint(over, 'drop', false); paint(next, 'drop', true); over = next; }
  };
  const tick = () => { if (scroll) { scrollBy(0, scroll); look(); } frame = requestAnimationFrame(tick); };
  const move = m => {
    if (m.pointerId !== e.pointerId) return;
    last = m;
    if (!chip) {
      if (Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return;
      dragged = true; closePanel();
      chip = tint(el('div', { className: 'chip' }), area ?? 0);
      chip.textContent = item === null ? title(area) : promptName(item);
      document.body.append(chip);
      paint(from, 'lifted', true);
      frame = requestAnimationFrame(tick);
    }
    chip.style.left = `${m.clientX}px`; chip.style.top = `${m.clientY}px`;
    scroll = m.clientY < 60 ? -8 : m.clientY > innerHeight - 60 ? 8 : 0;
    look();
  };
  const end = drop => {
    cancelAnimationFrame(frame);
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop); removeEventListener('keydown', key);
    chip?.remove(); paint(from, 'lifted', false); paint(over, 'drop', false);
    if (drop && over) { const to = +over.dataset.at; item === null ? swapAreas(area, to) : swapPrompts(area, item, to); }
    else if (!chip) handle.focus();
  };
  const up = u => { if (u.pointerId === e.pointerId) end(true); };
  const stop = () => end(false);
  const key = k => { if (k.key === 'Escape') end(false); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', stop); addEventListener('keydown', key);
}

// ---------- Writing ----------
function field({ id, of = id.replace(/-twin$/, ''), label, value, oneLine, placeholder = '', set, focus, blur = () => {} }) {
  return el('textarea', {
    id, value, placeholder, maxLength: LONGEST, rows: 1, dir: 'auto', 'aria-label': label, autocomplete: 'off', data: { f: of },
    on: {
      input: e => {
        if (oneLine && /[\r\n]/.test(e.target.value)) e.target.value = e.target.value.replace(/\s*[\r\n]+\s*/g, ' ');
        if (e.target.value.length >= LONGEST) toast('This space is full now, so anything after this point isn’t kept. Another space can hold the rest.', true);
        set(e.target.value);
        log(e.target.dataset.f);
        for (const t of document.querySelectorAll(`textarea[data-f="${e.target.dataset.f}"]`)) { if (t !== e.target) t.value = e.target.value; fit(t); }
        placeTip();
        after();
      },
      keydown: e => { if (oneLine && e.key === 'Enter' && !e.isComposing) e.preventDefault(); },
      focus, blur,
    },
  });
}
const credit = () => el('p', { className: 'credit', textContent: CREDIT });
const titleField = () => field({ id: 'title', label: 'Title', value: doc.title, oneLine: true, placeholder: DEFAULT_TITLE, set: v => { doc.title = v; }, focus: () => pick(null, null) });
const centreField = () => field({ id: 'centre', label: 'Centre', value: doc.centre, oneLine: true, placeholder: CENTRE_PLACEHOLDER, set: v => { doc.centre = v; }, focus: () => pick(null, null) });
const nameField = (i, twin = '') => field({ id: `name-${i}${twin}`, label: `Name of area ${i + 1}`, value: doc.areas[i].name, oneLine: true, placeholder: 'Name this area', set: v => { doc.areas[i].name = v; }, focus: () => pick(i, null) });
const PLAIN = 'Write here';
const invite = k => (!doc.prompts[k].trim() ? BLANK_HINT : wide ? PLAIN : `${PLAIN}, or leave it open`); // what an empty cell says
const itemField = (i, k) => field({ id: `item-${i}-${k}`, label: `${promptName(k)}, area ${i + 1}`, value: doc.areas[i].items[k], placeholder: invite(k), set: v => { doc.areas[i].items[k] = v; showHint(i, k); }, focus: () => { pick(i, k); showHint(i, k); }, blur: () => app.querySelector('.hint')?.remove() });
// In a small cell the hint has its own little note under the cell, only while someone is there and hasn't written yet
function showHint(i, k) {
  app.querySelector('.hint')?.remove();
  const t = $(`item-${i}-${k}`), text = !t.value && t.dataset.hint;
  if (!text) return;
  const note = el('div', { className: 'hint', textContent: text });
  const sheet = t.closest('.sheet');
  sheet.append(note);
  const c = t.parentElement.getBoundingClientRect(), s = sheet.getBoundingClientRect();
  note.style.top = `${c.bottom - s.top + 4}px`;
  note.style.left = `${Math.min(c.left - s.left, s.width - note.offsetWidth - 8)}px`;
}
const promptField = (i, k) => field({ id: `prompt-${i}-${k}`, of: `prompt-${k}`, label: `${Word} ${k + 1}, the same in every area`, value: doc.prompts[k], oneLine: true, placeholder: WORD.add, set: v => { doc.prompts[k] = v; for (const t of app.querySelectorAll(`[id^=item-][id$="-${k}"]`)) { delete t.dataset.hint; t.placeholder = invite(k); fit(t); } }, focus: () => { pick(i, k); share(i, k); }, blur: unshare });
const freeField = i => field({ id: `free-${i}`, label: `Free space in area ${i + 1}`, value: doc.areas[i].freeText, placeholder: 'Write anything, or leave it open for your pen', set: v => { doc.areas[i].freeText = v; }, focus: () => pick(i, null) });

// While a shared title is edited, show that it is the same one in every area
function share(i, k) {
  unshare();
  if (!wide) return;
  for (const c of app.querySelectorAll(`[data-kind="prompt"][data-at="${k}"]`)) c.classList.add('shared');
  if (open === null) return; // the colour shows it on the chart; with one area open, the others are out of sight
  $(`prompt-${i}-${k}`).parentElement.append(el('div', { className: 'tip', textContent: 'Changes in every area' }));
  placeTip();
}
// The note stays inside the title's own cell, clear of anything written: beside the title, or just under the writing.
// A small cell with no room left goes without it; the lit titles still show what changes.
function placeTip() {
  const tip = app.querySelector('.tip');
  if (!tip) return;
  const cell = tip.parentElement, head = cell.querySelector('.prompt'), text = cell.querySelector('textarea:not(.prompt)');
  const w = tip.offsetWidth, h = tip.offsetHeight, side = parseFloat(getComputedStyle(head).paddingLeft), grip = 25; // the dots of the handle
  const line = textHeight(head);
  ruler.style.width = 'max-content';
  const beside = line < parseFloat(getComputedStyle(head).lineHeight) * 1.5 && side + ruler.offsetWidth + 10 + w + side <= cell.clientWidth;
  const top = beside ? (head.offsetHeight - h) / 2 : (text.value ? text.offsetTop + parseFloat(getComputedStyle(text).paddingTop) + textHeight(text) : head.offsetHeight) + 4;
  const room = beside || (side + w + 3 <= cell.clientWidth && top + h + 3 <= cell.clientHeight && (top + h <= cell.clientHeight - grip || side + w <= cell.clientWidth - grip));
  // Right-to-left titles start at the other side
  const flip = getComputedStyle(head).direction === 'rtl';
  tip.style.top = `${top}px`;
  tip.style[beside === flip ? 'left' : 'right'] = `${side}px`;
  tip.style[beside === flip ? 'right' : 'left'] = 'auto';
  tip.style.visibility = room ? 'visible' : 'hidden';
}
function unshare() {
  for (const c of app.querySelectorAll('.shared')) c.classList.remove('shared');
  app.querySelector('.tip')?.remove();
}

// How tall a text is at its cell's width, measured outside the field so typing and undo are not disturbed
const ruler = el('div', { className: 'ruler', 'aria-hidden': 'true' });
document.body.append(ruler);
function textHeight(t) {
  const c = getComputedStyle(t);
  for (const k of ['fontFamily', 'fontSize', 'letterSpacing', 'lineHeight']) ruler.style[k] = c[k];
  ruler.style.fontWeight = t.value ? c.fontWeight : getComputedStyle(t, '::placeholder').fontWeight || c.fontWeight;
  ruler.style.width = `${t.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)}px`;
  ruler.textContent = (t.value || t.placeholder).replace(/\n$/, '\n ');
  return ruler.offsetHeight;
}

// Whether a word of a name is too long for its line, so that it would be cut in two
const pen = document.createElement('canvas').getContext('2d');
function wordBreaks(t) {
  const c = getComputedStyle(t);
  pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
  const room = t.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
  return t.value.split(/\s+/).some(word => pen.measureText(word).width > room);
}

// Shrink long text a little to fit its cell on the full chart
function fit(t) {
  if (!wide || !t.closest('.cell')) return;
  const cell = t.parentElement, head = cell.querySelector('.prompt'), t2 = cell.querySelector('textarea:not(.prompt)');
  const middle = cell.matches('.name, .centre, .title');
  const over = () => {
    if (middle) return textHeight(t) > cell.clientHeight - 4 || wordBreaks(t);
    if (head) { head.style.height = '0'; head.style.height = `${Math.min(head.scrollHeight, cell.clientHeight * 0.6)}px`; }
    return t2.scrollHeight > t2.clientHeight + 1 || (!!head && head.scrollHeight > head.clientHeight + 1);
  };
  cell.style.removeProperty('--fs');
  const hint = middle || t2.value ? '' : t2.dataset.hint ?? t2.placeholder;
  delete t2.dataset.hint;
  if (hint) t2.placeholder = ''; // it is only seen for a moment, so it never makes the words around it smaller
  const base = parseFloat(getComputedStyle(t2).fontSize);
  let s = base;
  const least = Math.max(9, base * getComputedStyle(cell).getPropertyValue('--shrink'));
  let more = over();
  while (more && s > least) { s = Math.max(least, s - 0.5); cell.style.setProperty('--fs', `${s}px`); more = over(); }
  if (hint) { // the hint alone gets smaller instead
    t2.placeholder = hint;
    t2.style.removeProperty('--hint');
    let h = s;
    while (h > 11 && over()) t2.style.setProperty('--hint', `${h = Math.max(11, h - 0.5)}px`);
    if (hint !== PLAIN && (cell.clientWidth < 110 || over())) { // too small a cell to read it in: it opens under the cell instead
      t2.dataset.hint = hint; t2.placeholder = PLAIN; t2.style.removeProperty('--hint');
    }
  }
  if (middle) t.style.paddingTop = `${Math.max(2, Math.floor((cell.clientHeight - textHeight(t)) / 2))}px`;
}
const fitAll = () => { for (const t of app.querySelectorAll('.cell textarea:not(.prompt)')) fit(t); placeTip(); };

function after() {
  if (wide) tools(); else preview();
  keep();
}

// ---------- Style: colours and lettering ----------
function setStyle(part, id, spoken) { // part: 'theme' or 'lettering'
  if (doc[part] === id) return;
  doc[part] = id;
  log(part);
  paintTheme(); paintLettering();
  if (wide) fitAll();
  keep();
  say(spoken);
}
// A small chart: the middle and the 8 areas, on the colour of the cells
function swatch(t) {
  const dot = c => { const i = el('i'); i.style.background = c.strong; i.style.borderColor = c.edge ?? 'transparent'; return i; };
  const dots = Array(9);
  dots[4] = dot({ strong: t.centre.light, edge: t.centre.strong });
  t.areas.forEach((c, i) => { dots[PLACES[i]] = dot(c); });
  const s = el('span', { className: 'swatch', 'aria-hidden': 'true' }, ...dots);
  s.style.background = t.areas[0].light;
  return s;
}
function openStyle() {
  const choice = (part, x, look, spoken) => el('button', { type: 'button', id: `${part}-${x.id}`, 'aria-pressed': String(x.id === doc[part]), on: { click: e => {
    setStyle(part, x.id, spoken);
    for (const b of e.currentTarget.closest('.pop').querySelectorAll(`[id^=${part}-]`)) b.setAttribute('aria-pressed', String(b === e.currentTarget));
  } } }, look, x.name);
  const letters = l => { const n = el('span', { className: 'letters', 'aria-hidden': 'true', textContent: 'Aa' }); n.style.fontFamily = family(l); return n; };
  const row = (name, ...buttons) => [el('span', { textContent: name }), el('div', {}, ...buttons)];
  const box = el('div', { className: 'pop styles', role: 'group', 'aria-label': 'Style' },
    ...[...new Set(THEMES.map(t => t.row))].flatMap(r => row(r, ...THEMES.filter(t => t.row === r).map(t => choice('theme', t, swatch(t), `${t.name} colours`)))),
    ...row('Lettering', ...LETTERINGS.map(l => choice('lettering', l, letters(l), `${l.name} lettering`))));
  $('look').append(box);
  // on a phone, under the small chart, so it stays in view while the style changes
  if (!wide) box.style.top = `${app.querySelector('.frame').getBoundingClientRect().bottom - $('look').getBoundingClientRect().top + 6}px`;
  openPanel(style, box, () => box.remove());
  $(`theme-${doc.theme}`).focus({ preventScroll: true });
  if (!wide) box.scrollIntoView({ block: 'nearest' });
}
// Outside the sheet, because the sheet shows only what the files will show: in the bar, or above the small chart on a phone.
const style = $('style');
style.prepend(...[0, 2, 5].map(i => tint(el('i'), i)));
style.onclick = () => { if (isOpen(style)) closePanel(true); else openStyle(); };
function placeStyle() {
  if (wide) document.querySelector('.bar').append($('look')); else app.before($('look'));
}

// ---------- Full chart ----------
function pick(area, item) {
  if (!wide || (sel.area === area && sel.item === item)) return;
  sel = { area, item };
  mark(); tools();
}
function mark() {
  for (const b of app.querySelectorAll('.block[data-kind]')) b.classList.toggle('sel', +b.dataset.at === sel.area);
}
function moveArea(i) {
  const b = (d, sign) => el('button', { type: 'button', id: `move-area-${d}`, className: 'arrow', disabled: i + d < 0 || i + d > 7, textContent: sign, title: d < 0 ? 'Earlier' : 'Later', 'aria-label': `Move area ${d < 0 ? 'earlier' : 'later'}`,
    on: { pointerdown: e => { if (e.pointerType === 'mouse') e.preventDefault(); }, click: () => { moveBy(i, null, d); $(`move-area-${d}`)?.focus(); } } });
  return el('span', { className: 'move' }, el('span', { textContent: 'Move' }), b(-1, '←'), b(1, '→'));
}
const freeSwitch = i => el('label', { className: 'switch' }, el('input', { type: 'checkbox', role: 'switch', id: 'free-switch', checked: doc.areas[i].free, on: { change: e => { setFree(i, e.target.checked); $('free-switch')?.focus(); } } }), 'Free space');
let shown;
// The panel for the selected area, in that area's colour. Only what acts on the area goes here.
function tools() {
  const box = $('tools'), { area } = sel;
  const key = JSON.stringify([area, open, area !== null && [title(area), doc.areas[area].free]]);
  if (key === shown) return;
  shown = key;
  if (area === null) { box.replaceChildren(); return; }
  const larger = el('button', { type: 'button', id: 'larger', title: 'Open larger', 'aria-label': 'Open larger', on: { click: () => go(area) } });
  larger.innerHTML = GROW; // fixed drawing, no typed text
  larger.append(el('span', { textContent: 'Open larger' }));
  box.replaceChildren(
    tint(el('div', { className: 'panel', role: 'group', 'aria-label': `Selected area: ${title(area)}` }, el('b', { textContent: title(area), title: title(area) }), freeSwitch(area), ...(open === null ? [larger] : []), moveArea(area)), area));
}
function block(i, first) {
  const a = doc.areas[i], one = open !== null;
  const name = el('div', { className: 'cell name' }, nameField(i));
  if (!one) {
    const grow = el('button', { type: 'button', id: `grow-${i}`, className: 'grip grow', title: 'Open larger', 'aria-label': `Open ${title(i)} larger`, on: { click: () => go(i) } });
    grow.innerHTML = GROW; // fixed drawing, no typed text
    name.append(grow, grip(i, null));
  }
  const b = tint(el('div', { className: `block${a.free ? ' free' : ''}`, role: 'group', 'aria-label': `Area ${i + 1}`, data: { kind: 'area', at: i } }), i);
  if (a.free) b.append(name, el('div', { className: 'cell' }, freeField(i)));
  else {
    const cells = Array(9);
    cells[4] = name;
    PLACES.forEach((p, k) => {
      const head = promptField(i, k);
      head.className = 'prompt';
      head.tabIndex = i === first ? 0 : -1; // shared, so the Tab key visits each one once
      cells[p] = el('div', { className: 'cell item', data: { kind: 'prompt', at: k } }, head, itemField(i, k), grip(i, k));
    });
    b.append(...cells);
  }
  return b;
}
function drawWide() {
  const sheet = el('div', { className: 'sheet' });
  shown = null;
  if (open !== null) {
    sheet.append(el('div', { className: 'chart one' }, block(open, open)));
  } else {
    const blocks = Array(9), mid = Array(9), first = doc.areas.findIndex(a => !a.free);
    mid[4] = tintCentre(el('div', { className: 'cell centre' }, centreField()));
    doc.areas.forEach((a, i) => {
      mid[PLACES[i]] = tint(el('div', { className: 'cell name', data: { kind: 'area', at: i } }, nameField(i, '-twin'), grip(i, null, '-twin')), i);
      blocks[PLACES[i]] = block(i, first);
    });
    blocks[4] = el('div', { className: 'block', role: 'group', 'aria-label': 'Centre' }, ...mid);
    sheet.append(tintCentre(el('div', { className: 'cell title' }, titleField())), el('div', { className: 'chart' }, ...blocks), credit());
  }
  app.replaceChildren(...(open === null ? [] : [steps(`Area ${open + 1} of 8`, 'Whole chart')]), el('div', { className: 'frame' }, sheet));
  mark(); tools(); fitAll();
}
// Back to everything, and on to the next area
function steps(heading, back) {
  const b = (id, t, to, off) => el('button', { type: 'button', id, textContent: t, disabled: !!off, on: { click: () => go(to) } });
  return el('div', { className: 'row steps' }, b('back', back, null), el('h2', { id: 'edit-title', tabIndex: -1, textContent: heading }), el('span', {}, b('prev', 'Previous', open - 1, open === 0), ' ', b('next', 'Next', open + 1, open === 7)));
}

// ---------- Small screens ----------
function preview() {
  const chart = $('preview');
  if (!chart) return;
  const div = (cls, text) => el('div', { className: `cell ${cls}`, dir: 'auto', textContent: text });
  const blocks = Array(9), mid = Array(9);
  $('preview-title').textContent = doc.title.trim() || DEFAULT_TITLE;
  mid[4] = tintCentre(div('centre', doc.centre));
  doc.areas.forEach((a, i) => {
    mid[PLACES[i]] = tint(div('name', a.name), i);
    const b = tint(el('button', { type: 'button', id: `see-${i}`, className: `block${a.free ? ' free' : ''}${open === i ? ' on' : ''}`, 'aria-label': `Edit ${title(i)}`, on: { click: () => go(i) } }), i);
    if (a.free) b.append(div('name', a.name), div('', a.freeText));
    else { const c = Array(9); c[4] = div('name', a.name); PLACES.forEach((p, k) => { c[p] = div('item', a.items[k]); if (doc.prompts[k].trim()) c[p].prepend(el('b', { textContent: doc.prompts[k] })); }); b.append(...c); }
    blocks[PLACES[i]] = b;
  });
  blocks[4] = el('button', { type: 'button', id: 'see-centre', className: 'block', 'aria-label': 'All areas', on: { click: () => go(null, 'areas') } }, ...mid);
  chart.replaceChildren(...blocks);
}
function go(i, show = tab) {
  const from = open;
  open = i; tab = show;
  sel = { area: i ?? from, item: null };
  render();
  if (wide) {
    if (i === null) $(`grow-${from}`)?.focus({ preventScroll: true }); else $('edit-title').focus({ preventScroll: true });
    app.scrollIntoView({ block: 'start' });
  } else {
    const h = i === null ? $(`tab-${tab}`) : $('edit-title');
    h.focus({ preventScroll: true });
    (i === null ? h.parentElement : h.closest('.steps')).scrollIntoView({ block: 'start' });
  }
}
function upDown(i, k) {
  const at = k ?? i, what = k === null ? title(i) : promptName(k);
  const b = (d, sign, word) => el('button', { type: 'button', id: `go-${i}-${k ?? 'name'}-${d}`, disabled: at + d < 0 || at + d > 7, textContent: sign, 'aria-label': `Move ${what} ${word}`,
    on: { click: () => { moveBy(i, k, d); $(k === null ? `go-${i + d}-name-${d}` : `go-${i}-${k + d}-${d}`)?.focus(); } } });
  return el('div', { className: 'moves' }, b(-1, '↑', 'up'), b(1, '↓', 'down'));
}
function drawNarrow() {
  const edit = el('section', { className: 'edit' });
  if (open === null) {
    const t = (id, text) => el('button', { type: 'button', id: `tab-${id}`, role: 'tab', 'aria-selected': String(tab === id), 'aria-controls': 'tab-panel', tabIndex: tab === id ? 0 : -1, textContent: text, on: { click: () => go(null, id) } });
    const panel = el('div', { id: 'tab-panel', className: 'edit', role: 'tabpanel', 'aria-labelledby': `tab-${tab}` });
    edit.append(el('div', { className: 'tabs', role: 'tablist', on: { keydown: e => { if (/^Arrow(Left|Right)$/.test(e.key)) go(null, tab === 'areas' ? 'prompts' : 'areas'); } } }, t('areas', 'Your areas'), t('prompts', `Your ${WORD.many}`)), panel);
    if (tab === 'areas') {
      panel.append(el('h2', { textContent: 'Title' }), el('div', { className: 'field' }, titleField()), el('h2', { textContent: 'Centre' }), el('div', { className: 'field' }, centreField()), el('h2', { textContent: '8 areas' }),
        ...doc.areas.map((a, i) => tint(el('div', { className: 'card name', data: { kind: 'area', at: i } }, grip(i, null), nameField(i), upDown(i, null),
          el('button', { type: 'button', id: `open-${i}`, className: 'open', textContent: a.free ? 'Open its free space' : 'Write in this area', 'aria-label': `Open ${title(i)}`, on: { click: () => go(i) } })), i)));
    } else {
      panel.append(el('p', { className: 'note', textContent: 'The same in every area. When one moves, what you wrote under it moves too.' }),
        ...doc.prompts.map((_, k) => el('div', { className: 'card plain', data: { kind: 'prompt', at: k } }, grip(null, k), promptField(null, k), upDown(null, k))));
    }
  } else {
    const i = open, a = doc.areas[i];
    edit.append(steps(`Area ${i + 1}`, 'All areas'), tint(el('div', { className: 'this-area' }, el('div', { className: 'card name solo' }, nameField(i)), freeSwitch(i)), i));
    if (a.free) { const t = freeField(i); t.className = 'big'; edit.append(tint(el('div', { className: 'card solo' }, t), i)); }
    else edit.append(...a.items.map((_, k) => tint(el('div', { className: 'card solo' }, doc.prompts[k].trim() ? el('label', { htmlFor: `item-${i}-${k}`, textContent: doc.prompts[k] })
        : el('button', { type: 'button', id: `add-${k}`, className: 'add', textContent: WORD.add, on: { click: () => { go(null, 'prompts'); $(`prompt-null-${k}`).focus(); } } }), itemField(i, k)), i)),
      el('button', { type: 'button', id: 'edit-prompts', textContent: `Change or reorder the ${WORD.many}`, on: { click: () => go(null, 'prompts') } }));
  }
  app.replaceChildren(el('div', { className: 'frame' }, el('div', { className: 'sheet' }, tintCentre(el('div', { className: 'cell title', id: 'preview-title', dir: 'auto' })), el('div', { className: 'chart', id: 'preview' }), credit())), edit);
  preview();
}

const WIDE = 700;
function render() {
  const y = scrollY;
  closePanel();
  wide = innerWidth >= WIDE;
  app.className = !wide ? 'narrow' : innerWidth < 1000 ? 'wide tall' : 'wide'; // upright tablets get a taller chart
  paintTheme(); paintLettering();
  placeStyle();
  if (wide) drawWide(); else drawNarrow();
  $('about').hidden = !wide && open !== null; // not while writing in one area on a phone
  scrollTo(0, y);
  keep();
}

// ---------- Files ----------
const host = window.claude;
const saver = host?.use ? host.use('downloads').catch(() => null) : null;

async function save(filename, blob) { // true when the file was handed over
  if (host?.use) {
    const d = await Promise.race([saver, new Promise(r => setTimeout(r, 15000, null))]);
    if (!d) { toast('Files can’t be downloaded in this view. Your words are still here. It should work in a browser where you’re signed in to Claude.', true); return false; }
    try { await d.save({ filename, data: blob }); return true; } catch (e) {
      if (e?.code === 'declined') toast('That’s okay, nothing was downloaded. Your words are still here.');
      else if (e?.code === 'rate_limited') toast('Another download is still waiting for your answer. Take your time, then try again.');
      else toast('The file couldn’t be downloaded here. Your words are still on this page. A browser on a computer may work better.', true);
      return false;
    }
  }
  const url = URL.createObjectURL(blob), a = el('a', { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

async function exportJSON() {
  const text = write(doc);
  if (await save(fileName(doc.title, 'json'), new Blob([text], { type: 'application/json' }))) { exported.add(text); keep(); toast('Your JSON file is ready. Open it here whenever you’d like to come back.'); }
}

async function exportMarkdown() {
  if (await save(fileName(doc.title, 'md'), new Blob([markdown(doc)], { type: 'text/markdown' }))) toast('Your Markdown file is ready. You can give it to an AI, or keep it as notes.');
}

let paper = /[-_](US|CA|MX|PH|CL|CO)\b/i.test(navigator.language) ? 'letter' : 'a4'; // the usual one for this person's region
function paintPaper() { for (const b of $('paper').children) b.setAttribute('aria-pressed', String(b.id === paper)); }

async function exportChart(type) { // 'pdf', 'pen' (the PDF with room for handwriting), 'png' or 'svg'
  const b = $('export'), pen = type === 'pen', ext = pen ? 'pdf' : type, T = ext.toUpperCase();
  b.disabled = true; b.textContent = `Making your ${T}…`;
  try {
    const { makePDF, makePicture } = await import('./pdf.js');
    const copy = structuredClone(doc), r = await (ext === 'pdf' ? makePDF(copy, pen ? 'pen' : paper) : makePicture(copy, type));
    b.textContent = 'Almost ready…';
    if (await save(fileName(doc.title, ext, pen ? ' with room to write' : ''), r.blob)) {
      const some = r.small.slice(0, 3).join(', ') + (r.small.length > 3 ? ` and ${r.small.length - 3} more` : '');
      toast(r.small.length ? `Your ${T} is ready, with everything in it. You wrote a lot in ${some}, so the text is smaller there.` : `Your ${T} is ready.`, r.small.length > 0);
    }
  } catch (e) {
    console.error(e);
    toast(`The ${T} didn’t work this time. Your words are still here.${host?.use || ext !== 'pdf' ? ' Please try again.' : ' You can also use your browser’s Print and choose “Save as PDF”.'}`, true);
  }
  b.disabled = false; b.textContent = 'Download';
}

// The Export menu, and the phone's "More" menu
for (const id of ['export', 'more']) {
  const b = $(id), list = $(`${id}-menu`);
  b.onclick = () => {
    if (isOpen(b)) { closePanel(true); return; }
    list.hidden = false;
    openPanel(b, list, () => { list.hidden = true; });
    list.querySelector('button').focus();
  };
  list.addEventListener('click', e => { if (e.target.closest('button:not([aria-pressed])')) closePanel(true); }, true); // before the choice itself runs
}
$('export-menu').onclick = e => {
  const id = e.target.closest('button')?.id;
  if (id === 'letter' || id === 'a4') { paper = id; paintPaper(); return; }
  const type = id?.split('-')[1];
  if (type === 'json') exportJSON(); else if (type === 'md') exportMarkdown(); else if (type) exportChart(type);
};

// Takes the place of the whole sheet, as one step that Undo brings back
function replaceWith(next) {
  doc = next; exported.add(write(doc)); log(); sel = { area: null, item: null }; open = null;
  render();
}

// The example is a JSON file like any other, example.json. To change it, download a new one here and put it in its place.
$('example').onclick = async () => {
  try {
    const r = await fetch(new URL('example.json', import.meta.url));
    if (!r.ok) throw new Error(r.status);
    const next = read(await r.text()), had = written();
    if (had && !await ask('See the example here?', `It takes the place of what you’ve written${changed() ? ', and some of that isn’t in a JSON file yet' : ''}. Undo brings your words back while this page stays open.`, 'See the example')) return;
    example = write(next);
    replaceWith(next);
    toast(`Here’s one way it can look. ${had ? 'Undo brings your words back.' : `When you’re ready for your own, press ${wide ? '' : '⋯, then '}Clear.`}`);
  } catch (e) { console.error(e); toast('The example didn’t open this time. Your page is just as it was.'); }
};

$('why').onclick = () => {
  $('about').hidden = false; // it is hidden on a phone while one area is open
  $('why-title').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('why-title').focus({ preventScroll: true });
};

$('import-json').onclick = $('more-import').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    if (f.size > 5e6) throw new Error('This file is too big to open here. Please choose a JSON file you downloaded here.');
    const next = read(await f.text());
    if (written() && !await ask('Open this file here?', changed() ? 'It takes the place of what you’ve written, and some of that isn’t in a JSON file yet. You can keep this page and download one first. Undo can also bring your words back while this page stays open.' : 'It takes the place of what’s here now. Undo can bring that back while this page stays open.', 'Open the file')) return;
    replaceWith(next);
    toast('Welcome back. Everything from your file is here.');
  } catch (err) { toast(`${err.message} Your page is just as it was.`, true); }
};

// Clear: an untouched example gives the first page back. Otherwise people choose what to clear.
const CLEARED = { actions: 'The actions are cleared.', prompts: `The ${WORD.many} are cleared.`, everything: 'Everything is open now.' };
$('clear-open').onclick = $('more-clear').onclick = () => {
  if (write(doc) !== example) { $('clear').showModal(); $('clear-stay').focus({ preventScroll: true }); $('clear').scrollTop = 0; return; }
  replaceWith(blank());
  toast('A fresh page, ready for your own words.');
};
$('clear').onclick = e => {
  const what = e.target.closest('button')?.id.slice('clear-'.length);
  if (!what) return;
  $('clear').close();
  if (what === 'stay') return;
  const next = CLEAR[what](doc);
  if (write(next) === write(doc)) { toast('There was nothing to clear there. Your page is just as it was.'); return; }
  doc = next; log();
  if (what === 'everything') { sel = { area: null, item: null }; open = null; }
  render(); keep();
  toast(`${CLEARED[what]} Undo brings your words back.`);
};

addEventListener('beforeunload', e => { if (changed()) { e.preventDefault(); e.returnValue = true; } });

// On a Claude page, a new version of the page reloads it: hand the open work across that reload.
function keep() { try { host?.hot?.snapshot(() => ({ text: write(doc), safe: changed() ? '' : write(doc), open })); } catch { /* not offered here */ }
  const name = doc.title.trim();
  document.title = name ? `${name} – ${APP_NAME}` : APP_NAME; // what the browser tab says
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
}

// iPhones and iPads zoom in on small text fields; this stops that and still allows pinching.
if (/iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
  document.querySelector('meta[name=viewport]').content += ', maximum-scale=1';

let width = innerWidth;
addEventListener('resize', () => {
  closePanel();
  if (innerWidth === width) return;
  width = innerWidth;
  if ((innerWidth >= WIDE) !== wide) {
    const id = document.activeElement?.id;
    render();
    $(id)?.focus();
  } else if (wide) { app.classList.toggle('tall', innerWidth < 1000); fitAll(); }
});

const start = d => {
  try { if (d?.text) {
      doc = read(d.text); open = d.open ?? null;
      // a page left open since before the shared titles existed gets them now, if its cells are still blank
      if (JSON.parse(d.text).version === 1 && doc.areas.every(r => r.items.every(t => !t))) doc.prompts = blank().prompts;
      // likewise, an untouched page from when the centre began as 2027 starts empty
      if (doc.centre === '2027' && doc.areas.every(r => !r.name && !r.freeText && r.items.every(t => !t))) doc.centre = '';
      if (d.safe === d.text) exported.add(write(doc));
      current = write(doc);
    } } catch { /* start fresh */ }
  paintPaper();
  document.querySelector('h1').textContent = APP_NAME;
  render();
  document.fonts?.ready.then(() => wide && fitAll());
};
if (host?.hot?.ready) host.hot.ready(start); else start(host?.hot?.data);
