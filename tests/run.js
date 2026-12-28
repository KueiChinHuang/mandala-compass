// Runs every test, or only the ones named: node tests/run.js full pen
// A few run side by side, half as many as this computer has cores. Set JOBS to choose the number: JOBS=1 node tests/run.js
const { spawn } = require('child_process');
const os = require('os'), path = require('path');
const TESTS = ['full', 'safety', 'example', 'clear', 'hints', 'names', 'tab', 'blank', 'pen', 'themes', 'letterings', 'tip', 'sweep', 'sweep claude'];
const named = process.argv.slice(2);
const list = named.length ? TESTS.filter(t => named.includes(t.split(' ')[0])) : TESTS;
const jobs = Number(process.env.JOBS) || Math.max(1, Math.floor(os.availableParallelism() / 2));
const server = process.env.BASE ? null : spawn(process.execPath, [path.join(__dirname, 'serve.js')], { stdio: 'ignore' });

const run = t => new Promise(done => {
  const [file, ...args] = t.split(' ');
  const test = spawn(process.execPath, [path.join(__dirname, `${file}.js`), ...args]);
  let out = '';
  for (const s of [test.stdout, test.stderr]) s.setEncoding('utf8').on('data', d => { out += d; });
  test.on('close', status => done({ out, bad: status !== 0 || /^FAIL/m.test(out) || !/ALL (OK|CLEAR|FINE)/.test(out) }));
});

setTimeout(async () => {
  const waiting = [...list], failed = [];
  const worker = async () => {
    for (let t; (t = waiting.shift());) {
      const { out, bad } = await run(t);
      console.log(bad ? 'FAIL' : 'ok  ', t);
      if (bad) { failed.push(t); console.log(out.split('\n').filter(l => !l.startsWith('ok ')).join('\n')); }
    }
  };
  await Promise.all(Array.from({ length: jobs }, worker));
  server?.kill();
  console.log(!list.length ? 'No test has that name.' : failed.length ? `${failed.length} of ${list.length} failed` : `All ${list.length} passed`);
  process.exitCode = failed.length || !list.length ? 1 : 0;
}, 500);
