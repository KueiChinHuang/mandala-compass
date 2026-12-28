// Makes the page in dist/: the plain files from site/, and the scripts from src/ turned into JavaScript.
// npm run build. Add -- --watch to keep going and pick up each change to a script.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), dist, { recursive: true });
const tsc = path.join(root, 'node_modules/typescript/bin/tsc');
process.exitCode = spawnSync(process.execPath, [tsc, '-p', root, ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1;
