// Shared by every test: the browser, where the page is, and where files and screenshots go.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const SITE = path.join(__dirname, '../dist/');
const OUT = path.join(__dirname, 'out/'); // not kept in Git
const BASE = process.env.BASE || 'http://localhost:8123/'; // set BASE to test a published page
fs.mkdirSync(OUT, { recursive: true });
// Put in place in one go, because tests that run side by side read it too
fs.writeFileSync(`${OUT}sample-${process.pid}.json`, JSON.stringify(require('./sample.js')));
fs.renameSync(`${OUT}sample-${process.pid}.json`, `${OUT}sample.json`);
module.exports = { chromium, SITE, OUT, BASE };
