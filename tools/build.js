// Makes the page in dist/: the plain files from site/, and the scripts from src/ turned into JavaScript.
// node tools/build.js, or npm run build. Add --watch to keep going and pick up each change to a script.
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), dist, { recursive: true });
const tsc = path.join(path.dirname(require.resolve('typescript/package.json')), 'bin/tsc');
process.exitCode = spawnSync(process.execPath, [tsc, '-p', root, ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1;
