// Names, words and defaults shared by the page and its files. Easy to change later. Colours are in themes.ts.
export const APP_NAME = 'Mandala Compass';
export const DEFAULT_TITLE = 'My Mandala'; // shown and exported while the title is empty
// The small line at the bottom of the sheet and of every PDF, PNG and SVG. It credits the sheet, not what people write in it.
export const CREDIT = `${APP_NAME} © 2026 Doris Huang`;
export const START_CENTRE = '';
export const CENTRE_PLACEHOLDER = 'What’s at the heart of this?'; // shown while the centre is empty, never printed
// The third level: one set of 8 titles shared by every area. WORD is what the page calls them.
export const WORD = { one: 'prompt', many: 'prompts', add: 'Add a prompt' }; // add shows where one is still blank
export const START_PROMPTS = [
  'Take a course or training', 'Read a book or magazine', 'Watch a film or series', 'Listen to a podcast',
  'Connect with someone new', 'Join a book club or study group with friends', 'Do something fun and playful', '',
]; // eight empty strings: start with none
// Shown faintly in an empty cell whose prompt is blank, never in a download. A cell with a prompt needs no hint.
export const BLANK_HINT = 'one small step you’d love to take';

// Position in a 3 x 3 square (0 to 8) of each of the 8 outer places.
export const PLACES = [0, 1, 2, 3, 5, 6, 7, 8];
