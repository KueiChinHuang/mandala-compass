// Shared by every test: the browser, where the page is, where files and screenshots go, and how a check is reported.
import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Browser } from 'playwright';
import SAMPLE from './sample.ts';

process.env.LC_ALL = 'C.UTF-8'; // else Chrome on a plain Linux names any non-English file "download"

export { chromium, SAMPLE };
export const SITE = path.join(import.meta.dirname, '../dist/'); // the built page: what people get
export const OUT = path.join(import.meta.dirname, 'out/'); // not kept in Git
export const BASE = process.env.BASE || 'http://localhost:8123/'; // set BASE to test a published page

fs.mkdirSync(OUT, { recursive: true });
// Put in place in one go, because tests that run side by side read it too
fs.writeFileSync(`${OUT}sample-${process.pid}.json`, JSON.stringify(SAMPLE));
fs.renameSync(`${OUT}sample-${process.pid}.json`, `${OUT}sample.json`);

let failed = 0;
export function ok(name: string, passed: unknown): void {
  if (!passed) failed++;
  console.log(passed ? 'ok  ' : 'FAIL', name);
}
// The last line of a test: run.ts looks for ALL OK. Anything thrown on the way ends the test without it.
export async function finish(browser: Browser): Promise<void> {
  await browser.close();
  console.log(failed ? `${failed} FAILED` : 'ALL OK');
}
