// Runs every test, or only the ones named: node tests/run.ts full pen
// firefox and webkit run only when they are named, because their browsers have to be installed first.
// A few run side by side, half as many as this computer has cores. Set JOBS to choose the number: JOBS=1 node tests/run.ts
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const TESTS = ['full', 'safety', 'example', 'clear', 'hints', 'names', 'tab', 'blank', 'pen', 'themes', 'letterings', 'tip', 'glide', 'sweep', 'words', 'access', 'languages'];
const BROWSERS = ['chromium', 'firefox', 'webkit'];
const named = process.argv.slice(2);
const list = named.length ? [...TESTS, ...BROWSERS].filter(t => named.includes(t)) : TESTS;
const jobs = Number(process.env.JOBS) || Math.max(1, Math.floor(os.availableParallelism() / 2));
const file = (name: string) => path.join(import.meta.dirname, `${name}.ts`);
const server = process.env.BASE ? null : spawn(process.execPath, [file('serve')], { stdio: 'ignore' });

const run = (name: string) => new Promise<{ out: string; bad: boolean }>(done => {
  const test = spawn(process.execPath, BROWSERS.includes(name) ? [file('browsers'), name] : [file(name)]);
  let out = '';
  for (const s of [test.stdout, test.stderr]) s.setEncoding('utf8').on('data', d => { out += d; });
  test.on('close', status => done({ out, bad: status !== 0 || /^FAIL/m.test(out) || !/ALL OK/.test(out) }));
});

await new Promise(r => setTimeout(r, 500)); // for the server to start
if (server && server.exitCode !== null) {
  console.log('The test server could not start. Is another one still running on port 8123?');
  process.exit(1);
}
const waiting = [...list], failed: string[] = [];
await Promise.all(Array.from({ length: jobs }, async () => {
  for (let name = waiting.shift(); name; name = waiting.shift()) {
    const { out, bad } = await run(name);
    console.log(bad ? 'FAIL' : 'ok  ', name);
    if (bad) { failed.push(name); console.log(out.split('\n').filter(l => !l.startsWith('ok ')).join('\n')); }
  }
}));
server?.kill();
console.log(!list.length ? 'No test has that name.' : failed.length ? `${failed.length} of ${list.length} failed` : `All ${list.length} passed`);
process.exitCode = failed.length || !list.length ? 1 : 0;
