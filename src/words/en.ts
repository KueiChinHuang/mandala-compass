// The English words that the scripts show. The other English words on the page are in site/index.html.
// Every language has the same list; the build stops if one is missing. n is a number that people see, counted from 1.
export const en = {
  ownName: 'English', // what the language is called in itself
  name: 'Mandala Compass',
  // The small line at the bottom of the sheet and of every PDF, PNG and SVG. It credits the sheet, not what people write in it.
  credit: 'Mandala Compass © 2026 Doris Huang',

  // ---------- The sheet ----------
  title: 'My Mandala', // shown and downloaded while the title is empty
  centreHint: 'What’s at the heart of this?', // shown while the centre is empty, never printed
  // The third level: one set of 8 small titles shared by every area. The page calls them prompts. Eight empty strings: start with none.
  startPrompts: [
    'Take a course or training', 'Read a book or magazine', 'Watch a film or series', 'Listen to a podcast',
    'Connect with someone new', 'Join a book club or study group with friends', 'Do something fun and playful', '',
  ],
  blankHint: 'one small step you’d love to take', // in an empty cell whose prompt is blank, never in a download
  writeHere: 'Write here',
  writeOrLeave: 'Write here, or leave it open',
  writeAnything: 'Write anything, or leave it open for your pen',
  nameArea: 'Name this area',
  addPrompt: 'Add a prompt',
  area: (n: number) => `Area ${n}`, // an area or a prompt without words of its own
  prompt: (n: number) => `Prompt ${n}`,

  // ---------- What a screen reader calls things ----------
  titleLabel: 'Title',
  centreLabel: 'Centre',
  nameLabel: (n: number, twin: boolean) => `Name of area ${n}${twin ? ', beside the centre' : ''}`,
  openBoxLabel: (area: string) => `Open box, ${area}`,
  itemLabel: (prompt: string, area: string) => `${prompt}, ${area}`,
  promptLabel: (n: number) => `Prompt ${n}, the same in every area`,
  selected: (area: string) => `Selected area: ${area}`,
  boxesIn: (area: string) => `Boxes in ${area}`,
  zoomInOn: (area: string) => `Zoom in on ${area}`,
  edit: (area: string) => `Edit ${area}`,

  // ---------- Buttons and headings ----------
  smallBoxes: '8 small boxes',
  openBox: '1 open box',
  zoomIn: 'Zoom in',
  wholeChart: 'Whole chart',
  allAreas: 'All areas',
  areaOf8: (n: number) => `Area ${n} of 8`,
  previous: 'Previous',
  next: 'Next',
  yourAreas: 'Your areas',
  yourPrompts: 'Your prompts',
  eightAreas: '8 areas',
  writeInArea: 'Write in this area',
  writeIn: (area: string) => `Write in this area: ${area}`,
  promptsNote: 'The same in every area. When one moves, what you wrote under it moves too.',
  changePrompts: 'Change or reorder the prompts',
  changesEverywhere: 'Changes in every area',
  download: 'Download',

  // ---------- Style ----------
  style: 'Style',
  manyColours: 'Many colours',
  oneColour: 'One colour',
  lettering: 'Lettering',
  coloursChosen: (name: string) => `${name} colours`,
  letteringChosen: (name: string) => `${name} lettering`,

  // ---------- Moving ----------
  dragArea: 'Drag to move, or click to choose',
  dragPrompt: 'Drag to move in every area, or click to choose',
  gripLabel: (name: string, everywhere: boolean) => `Move ${name}${everywhere ? ' in every area' : ''}. Drag, use the arrow keys, or select it to choose.`,
  move: (name: string) => `Move ${name}`,
  moveUp: (name: string) => `Move ${name} up`,
  moveDown: (name: string) => `Move ${name} down`,
  tradeWith: 'Trade places with',
  tradeEverywhereWith: 'Trade places in every area with',
  tradeWithName: (name: string) => `Trade places with ${name}`,
  areaMoved: (name: string, n: number) => `${name} is now in place ${n} of 8`,
  promptMoved: (name: string, n: number) => `${name} moved to place ${n} of 8 in every area`,

  // ---------- Messages ----------
  language: 'The page is in English now.',
  undone: 'Undone',
  redone: 'Redone',
  nowOpenBox: 'One open box. What you wrote in the small boxes is kept.',
  nowSmallBoxes: '8 small boxes. What you wrote in them is back.',
  full: 'This space is full now, so anything after this point isn’t kept. Another space can hold the rest.',
  cleared: { actions: 'The actions are cleared. Undo brings your words back.', prompts: 'The prompts are cleared. Undo brings your words back.', everything: 'Everything is open now. Undo brings your words back.' },
  nothingToClear: 'There was nothing to clear there. Your page is just as it was.',
  freshPage: 'A fresh page, ready for your own words.',

  // ---------- Opening a file or the example ----------
  openAsk: 'Open this file here?',
  openAskText: (unsaved: boolean): string => (unsaved
    ? 'It takes the place of what you’ve written, and some of that isn’t in a JSON file yet. You can keep this page and download one first. Undo can also bring your words back while this page stays open.'
    : 'It takes the place of what’s here now. Undo can bring that back while this page stays open.'),
  openYes: 'Open the file',
  opened: 'Welcome back. Everything from your file is here.',
  notOpened: (why: string) => `${why} Your page is just as it was.`,
  tooBig: 'This file is too big to open here. Please choose a JSON file you downloaded here.',
  notJSON: 'This file won’t open here. It may not be a JSON file, or part of it may be missing.',
  notOurs: 'This file seems to come from somewhere else. Please choose a JSON file you downloaded here.',
  tooNew: 'This file comes from a newer version of this page. To open it, reload the page and try again. Reloading clears what’s here, so download it first if you want to keep it.',
  incomplete: 'Part of this file seems to be missing, so it won’t open here. If you have an earlier copy, please try that one.',
  exampleAsk: 'See the example here?',
  exampleAskText: (unsaved: boolean) => `It takes the place of what you’ve written${unsaved ? ', and some of that isn’t in a JSON file yet' : ''}. Undo brings your words back while this page stays open.`,
  exampleYes: 'See the example',
  exampleOpened: (had: boolean, phone: boolean) => `Here’s one way it can look. ${had ? 'Undo brings your words back.' : `When you’re ready for your own, use the Clear button${phone ? ' in the ⋯ menu' : ''}.`}`,
  exampleFailed: 'The example didn’t open this time. Your page is just as it was.',

  // ---------- Downloads ----------
  savedJSON: 'Your JSON file is ready. Open it here whenever you’d like to come back.',
  savedMarkdown: 'Your Markdown file is ready. You can give it to an AI, or keep it as notes.',
  making: (type: string) => `Making your ${type}…`,
  ready: (type: string) => `Your ${type} is ready.`,
  // places: up to three places whose text came out small; more: how many others
  readySmall: (type: string, places: string[], more: number) => `Your ${type} is ready, with everything in it. You wrote a lot in ${places.join(', ')}${more ? ` and ${more} more` : ''}, so the text is smaller there.`,
  failed: (type: string) => `The ${type} didn’t work this time. Your words are still here.${type === 'PDF' ? ' You can also use your browser’s Print and choose “Save as PDF”.' : ' Please try again.'}`,
  penFile: ' with room to write', // at the end of the file's name
  place: {
    title: 'the title',
    centre: 'the centre',
    area: (n: number) => `area ${n}`,
    name: (n: number) => `the name of area ${n}`,
    openBox: (area: string) => `the open box in ${area}`,
    item: (prompt: string, n: number, area: string) => `“${prompt || `place ${n}`}” in ${area}`,
  },

  // ---------- The text for an AI (Markdown) ----------
  notes: {
    about: 'This is a mandala compass: one word or idea in the centre, 8 areas around it, and the same 8 prompts in every area with my own actions under them. Anything left open is open on purpose.',
    centre: 'In the centre:',
    centreOpen: 'left open',
    area: (n: number, name: string) => `Area ${n}: ${name || 'no name yet'}`,
    open: 'Left open.',
    openList: 'Left open:',
    colon: ':', // between a prompt and what is written under it
  },
};
export type Words = typeof en;
