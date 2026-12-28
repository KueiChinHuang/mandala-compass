// Runs every test, or only the ones named: node tests/run.js full pen
const { spawnSync, spawn } = require('child_process');
const path = require('path');
const TESTS = ['full', 'safety', 'example', 'clear', 'hints', 'names', 'tab', 'blank', 'pen', 'themes', 'letterings', 'tip', 'sweep', 'sweep claude'];
const named = process.argv.slice(2);
const list = named.length ? TESTS.filter(t => named.includes(t.split(' ')[0])) : TESTS;
const server = process.env.BASE ? null : spawn(process.execPath, [path.join(__dirname, 'serve.js')], { stdio: 'ignore' });
setTimeout(() => {
  const failed = [];
  for (const t of list) {
    const [file, ...args] = t.split(' ');
    const r = spawnSync(process.execPath, [path.join(__dirname, `${file}.js`), ...args], { encoding: 'utf8' });
    const out = r.stdout + r.stderr, bad = r.status !== 0 || /^FAIL/m.test(out) || !/ALL (OK|CLEAR|FINE)/.test(out);
    console.log(bad ? 'FAIL' : 'ok  ', t);
    if (bad) { failed.push(t); console.log(out.split('\n').filter(l => !l.startsWith('ok ')).join('\n')); }
  }
  server?.kill();
  console.log(!list.length ? 'No test has that name.' : failed.length ? `${failed.length} of ${list.length} failed` : `All ${list.length} passed`);
  process.exitCode = failed.length || !list.length ? 1 : 0;
}, 500);
