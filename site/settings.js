// Names, words and defaults shared by the page and its files. Easy to change later. Colours are in themes.js.
export const APP_NAME = 'Mandala Compass';
export const DEFAULT_TITLE = 'My Mandala'; // shown and exported while the title is empty
// The small line at the bottom of the sheet and of every PDF, PNG and SVG. It credits the sheet, not what people write in it.
export const CREDIT = `${APP_NAME} © 2026 Doris Huang`;
export const START_CENTRE = '';
export const CENTRE_PLACEHOLDER = 'What’s at the heart of this?'; // shown while the centre is empty, never printed
// The third level: one set of 8 titles shared by every area. WORD is what the page calls them.
export const WORD = { one: 'prompt', many: 'prompts', add: 'Add a prompt' }; // add shows where one is still blank
export const START_PROMPTS = [
  'Learn', 'Read', 'Watch', 'Listen', 'New connection', 'Community', 'Fun', '',
]; // eight empty strings: start with none
// What each starting prompt can mean: shown faintly in an empty cell, never in a download.
// A hint belongs to the words of its prompt, so it moves along with them and stops when they are changed.
const HINTS = {
  'Learn': 'a course, a class, a new skill',
  'Read': 'a book, a magazine, a poem',
  'Watch': 'a film, a series, a documentary',
  'Listen': 'a podcast, an album, an audiobook',
  'New connection': 'someone new to meet, and keep in touch with',
  'Community': 'a book club, a study group, time with friends',
  'Fun': 'something playful, just because',
};
const ANY_HINT = 'one small step you’d love to take'; // under a blank prompt, or one in people's own words
export const hintFor = prompt => (Object.hasOwn(HINTS, prompt.trim()) ? HINTS[prompt.trim()] : ANY_HINT);

// Position in a 3 x 3 square (0 to 8) of each of the 8 outer places.
export const PLACES = [0, 1, 2, 3, 5, 6, 7, 8];
