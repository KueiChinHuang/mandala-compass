// Makes the page in dist/: the plain files from site/, and the scripts from src/ turned into JavaScript.
// npm run build. Add -- --watch to keep going and pick up each change to a script.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), dist, { recursive: true });
const tsc = path.join(root, 'node_modules/typescript/bin/tsc');
const { status } = spawnSync(process.execPath, [tsc, '-p', root, ...process.argv.slice(2)], { stdio: 'inherit' });
if (status !== 0) process.exit(status ?? 1);

// Names every script that the page starts with in index.html. The browser then fetches them together,
// instead of finding each one inside another.
const scripts = new Set(['app.js']);
for (const file of scripts) // it also goes through the ones added on the way
  for (const [, to] of fs.readFileSync(path.join(dist, file), 'utf8').matchAll(/^(?:import|export) (?:[^'\n]* from )?'(\.[^'\n]+)';/gm))
    scripts.add(path.posix.join(path.posix.dirname(file), to!));
scripts.delete('app.js'); // the page names it already
const index = path.join(dist, 'index.html'), html = fs.readFileSync(index, 'utf8');
fs.writeFileSync(index, html.replace('</head>', () => [...scripts].map(file => `<link rel="modulepreload" href="${file}">\n`).join('') + '</head>'));
