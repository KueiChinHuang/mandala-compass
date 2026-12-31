// Makes the draft page in draft/, a copy of the built page to try on Claude before a change goes live: npm run draft
// It differs from the real page in three ways: its name, how a file is saved (claude-downloads.ts), and no
// Content-Security-Policy line, because Claude adds its own tools to the page and has its own rules for what may run.
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), draft = path.join(root, 'draft'), index = path.join(draft, 'index.html');
fs.rmSync(draft, { recursive: true, force: true });
fs.cpSync(path.join(root, 'dist'), draft, { recursive: true });

let html = fs.readFileSync(index, 'utf8');
const change = (from: RegExp, to: string): void => {
  if (!from.test(html)) throw new Error(`index.html has changed: nothing matches ${from}`);
  html = html.replace(from, to);
};
change(/<!--[^>]*-->\n<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '');
change(/<title>(.*)<\/title>/, '<title>$1 (draft)</title>\n<meta name="claude:search" content="A draft of Mandala Compass, a 9 by 9 mandala sheet to fill in, for trying a change before it goes live.">');
change(/<script type="module" src="app.js"[^>]*>/, '<script type="module" src="claude-downloads.js"></script>\n$&');
fs.writeFileSync(index, html);

const script = fs.readFileSync(path.join(import.meta.dirname, 'claude-downloads.ts'), 'utf8');
fs.writeFileSync(path.join(draft, 'claude-downloads.js'), stripTypeScriptTypes(script));
